from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, literal_column, or_, select
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import Category, Expense, User
from schemas import ExpenseCreate, ExpenseOut, ExpenseUpdate, SummaryOut

router = APIRouter(prefix="/expenses", tags=["Expenses"])


def check_category(db: Session, user: User, category_id: int | None):
    if category_id is None:
        return
    category = db.get(Category, category_id)
    if category is None or (category.user_id is not None and category.user_id != user.id):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid category.")


def get_own_expense(db: Session, user: User, expense_id: int) -> Expense:
    expense = db.get(Expense, expense_id)
    if expense is None or expense.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Expense not found.")
    return expense


@router.post("", response_model=ExpenseOut, status_code=status.HTTP_201_CREATED)
def add_expense(data: ExpenseCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    check_category(db, user, data.category_id)
    expense = Expense(user_id=user.id, **data.model_dump())
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return expense


@router.get("", response_model=list[ExpenseOut])
def list_expenses(
    start_date: date | None = None,
    end_date: date | None = None,
    category_id: int | None = None,
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Expense).where(Expense.user_id == user.id)
    if start_date:
        stmt = stmt.where(Expense.expense_date >= start_date)
    if end_date:
        stmt = stmt.where(Expense.expense_date <= end_date)
    if category_id is not None:
        stmt = stmt.where(Expense.category_id == category_id)
    stmt = stmt.order_by(Expense.expense_date.desc(), Expense.id.desc()).limit(limit).offset(offset)
    return db.scalars(stmt).unique().all()


@router.get("/summary", response_model=SummaryOut)
def spending_summary(
    start_date: date | None = None,
    end_date: date | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Totals for the dashboard. Defaults to the current month."""
    today = date.today()
    start_date = start_date or today.replace(day=1)
    end_date = end_date or today
    in_range = (
        Expense.user_id == user.id,
        Expense.expense_date >= start_date,
        Expense.expense_date <= end_date,
    )

    total, count = db.execute(
        select(func.coalesce(func.sum(Expense.amount), 0), func.count(Expense.id)).where(*in_range)
    ).one()

    cat_rows = db.execute(
        select(
            Category.id, Category.name, Category.icon, Category.color,
            func.sum(Expense.amount).label("total"), func.count(Expense.id).label("count"),
        )
        .select_from(Expense)
        .outerjoin(Category, Expense.category_id == Category.id)
        .where(*in_range)
        .group_by(Category.id, Category.name, Category.icon, Category.color)
        .order_by(func.sum(Expense.amount).desc())
    ).all()

    day_rows = db.execute(
        select(Expense.expense_date, func.sum(Expense.amount))
        .where(*in_range)
        .group_by(Expense.expense_date)
        .order_by(Expense.expense_date)
    ).all()

    total = Decimal(total)
    return {
        "start_date": start_date,
        "end_date": end_date,
        "total": total,
        "count": count,
        "by_category": [
            {
                "category_id": r.id,
                "name": r.name or "Uncategorised",
                "icon": r.icon or "❔",
                "color": r.color or "#9CA3AF",
                "total": r.total,
                "count": r.count,
                "percent": round(float(r.total / total * 100), 1) if total else 0,
            }
            for r in cat_rows
        ],
        "by_day": [{"date": d, "total": t} for d, t in day_rows],
    }


@router.get("/search", response_model=list[ExpenseOut])
def search_expenses(
    q: str | None = Query(None, max_length=100, description="Words to look for, e.g. 'pizza' or 'uber'"),
    category_id: int | None = None,
    min_amount: Decimal | None = Query(None, ge=0),
    max_amount: Decimal | None = Query(None, ge=0),
    start_date: date | None = None,
    end_date: date | None = None,
    limit: int = Query(50, ge=1, le=200),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Search engine: matches description, shop name and category, plus filters."""
    stmt = (
        select(Expense)
        .outerjoin(Category, Expense.category_id == Category.id)
        .where(Expense.user_id == user.id)
    )
    if q and q.strip():
        q = q.strip()
        like = f"%{q}%"
        stmt = stmt.where(
            or_(
                # full-text search ("eating" finds "eat", "Lunch with friends" finds "lunch")
                literal_column("expenses.search_vector").op("@@")(func.websearch_to_tsquery("english", q)),
                # partial words while typing ("caf" finds "Cafe")
                Expense.description.ilike(like),
                Expense.merchant.ilike(like),
                Category.name.ilike(like),
            )
        )
    if category_id is not None:
        stmt = stmt.where(Expense.category_id == category_id)
    if min_amount is not None:
        stmt = stmt.where(Expense.amount >= min_amount)
    if max_amount is not None:
        stmt = stmt.where(Expense.amount <= max_amount)
    if start_date:
        stmt = stmt.where(Expense.expense_date >= start_date)
    if end_date:
        stmt = stmt.where(Expense.expense_date <= end_date)
    stmt = stmt.order_by(Expense.expense_date.desc(), Expense.id.desc()).limit(limit)
    return db.scalars(stmt).unique().all()


# NOTE: /summary and /search must stay ABOVE this route,
# or FastAPI would treat "summary" as an expense_id.
@router.get("/{expense_id}", response_model=ExpenseOut)
def get_expense(expense_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return get_own_expense(db, user, expense_id)


@router.put("/{expense_id}", response_model=ExpenseOut)
def update_expense(
    expense_id: int, data: ExpenseUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    expense = get_own_expense(db, user, expense_id)
    changes = data.model_dump(exclude_unset=True)
    if "amount" in changes and changes["amount"] is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Amount can't be empty.")
    if "expense_date" in changes and changes["expense_date"] is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Date can't be empty.")
    if "category_id" in changes:
        check_category(db, user, changes["category_id"])
    for field, value in changes.items():
        setattr(expense, field, value)
    db.commit()
    db.refresh(expense)
    return expense


@router.delete("/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_expense(expense_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    expense = get_own_expense(db, user, expense_id)
    db.delete(expense)
    db.commit()
