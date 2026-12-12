import calendar
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from auth import get_current_user
from budget_engine import build_plan
from database import get_db
from models import BudgetPlan, Category, Expense, FixedExpense, User
from schemas import BudgetRequest, FixedExpenseIn, FixedExpenseOut

router = APIRouter(prefix="/budget", tags=["Budget planner"])

HISTORY_DAYS = 90  # how far back we look at spending habits


# ---------- Fixed bills (rent, electricity, water, LPG...) ----------
@router.get("/fixed", response_model=list[FixedExpenseOut])
def list_fixed(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(FixedExpense).where(FixedExpense.user_id == user.id).order_by(FixedExpense.id)).all()


@router.put("/fixed", response_model=list[FixedExpenseOut])
def replace_fixed(items: list[FixedExpenseIn], user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Saves the whole list of fixed bills at once (replaces the old list)."""
    if len(items) > 30:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "That's too many bills (max 30).")
    for item in items:
        if item.category_id is not None:
            cat = db.get(Category, item.category_id)
            if cat is None or (cat.user_id is not None and cat.user_id != user.id):
                raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Invalid category for '{item.name}'.")
    db.execute(delete(FixedExpense).where(FixedExpense.user_id == user.id))
    rows = [FixedExpense(user_id=user.id, **i.model_dump()) for i in items if i.amount > 0]
    db.add_all(rows)
    db.commit()
    return list_fixed(user, db)


# ---------- Generate a plan ----------
@router.post("/generate")
def generate_plan(req: BudgetRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    fixed_items = [
        {"name": f.name, "amount": float(f.amount), "frequency": f.frequency, "category_id": f.category_id}
        for f in db.scalars(select(FixedExpense).where(FixedExpense.user_id == user.id))
    ]
    categories = [
        {"id": c.id, "name": c.name, "icon": c.icon, "color": c.color, "is_essential": c.is_essential}
        for c in db.scalars(select(Category).where(or_(Category.user_id.is_(None), Category.user_id == user.id)))
    ]

    # Spending habits over the last 90 days (or since the first expense, if newer)
    today = date.today()
    since = today - timedelta(days=HISTORY_DAYS - 1)
    first_day = db.scalar(select(func.min(Expense.expense_date)).where(
        Expense.user_id == user.id, Expense.expense_date >= since))
    history_days = (today - first_day).days + 1 if first_day else 0
    history = {
        cid: float(total)
        for cid, total in db.execute(
            select(Expense.category_id, func.sum(Expense.amount))
            .where(Expense.user_id == user.id, Expense.expense_date >= since, Expense.expense_date <= today)
            .group_by(Expense.category_id)
        ).all()
    }

    plan = build_plan(
        period=req.period, income=req.income, savings_goal=req.savings_goal,
        fixed_items=fixed_items, categories=categories, history=history, history_days=history_days,
    )
    db.add(BudgetPlan(user_id=user.id, period=req.period, income=req.income,
                      savings_goal=plan["savings_goal"], start_date=today, plan=plan))
    db.commit()
    return plan


# ---------- Current plan + how you're doing ----------
def current_window(period: str, today: date):
    if period == "weekly":
        start = today - timedelta(days=today.weekday())  # Monday
        return start, start + timedelta(days=6)
    last_day = calendar.monthrange(today.year, today.month)[1]
    return today.replace(day=1), today.replace(day=last_day)


@router.get("/current")
def current_budget(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    record = db.scalar(
        select(BudgetPlan).where(BudgetPlan.user_id == user.id).order_by(BudgetPlan.id.desc()).limit(1)
    )
    if record is None:
        return {"plan": None, "progress": None}
    plan = record.plan

    today = date.today()
    start, end = current_window(plan["period"], today)
    spent = {
        cid: float(total)
        for cid, total in db.execute(
            select(Expense.category_id, func.sum(Expense.amount))
            .where(Expense.user_id == user.id, Expense.expense_date >= start, Expense.expense_date <= today)
            .group_by(Expense.category_id)
        ).all()
    }
    fixed_ids = set(plan.get("fixed_category_ids", []))
    flex_spent = sum(v for cid, v in spent.items() if cid not in fixed_ids)
    spendable = plan["flexible_total"] + plan["buffer"]
    remaining = spendable - flex_spent
    days_left = (end - today).days + 1

    categories, alerts = [], []
    for pc in plan["categories"]:
        s = spent.get(pc["category_id"], 0)
        pct = round(s / pc["limit"] * 100) if pc["limit"] else (100 if s else 0)
        state = "over" if pct > 100 else "warning" if pct >= 80 else "ok"
        if state == "over":
            alerts.append(f"{pc['icon']} {pc['name']} is over budget by ₹{round(s - pc['limit']):,}.")
        elif state == "warning":
            alerts.append(f"{pc['icon']} {pc['name']}: {pct}% used, ₹{round(pc['limit'] - s):,} left.")
        categories.append({**pc, "spent": round(s, 2), "percent": pct, "state": state})

    # spending in categories that weren't in the plan
    planned_ids = {pc["category_id"] for pc in plan["categories"]} | fixed_ids
    unplanned = sum(v for cid, v in spent.items() if cid not in planned_ids)

    return {
        "plan": plan,
        "created_on": record.start_date,
        "progress": {
            "start_date": start,
            "end_date": end,
            "days_left": days_left,
            "spent": round(flex_spent, 2),
            "spendable": spendable,
            "remaining": round(remaining, 2),
            "percent": round(flex_spent / spendable * 100) if spendable else 0,
            "safe_daily": max(round(remaining / days_left), 0),
            "unplanned_spent": round(unplanned, 2),
            "categories": categories,
            "alerts": alerts,
        },
    }
