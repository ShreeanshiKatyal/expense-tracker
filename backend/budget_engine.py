"""
The budget planner's "brain". Pure Python with no database code, so it's easy to test and explain.

How a plan is made:
  1. Convert every fixed bill to the plan's period (weekly or monthly).
  2. Money left to spend = income - fixed bills - savings goal.
  3. Look at what the user really spent per category recently (their habits).
  4. If habits fit the money left: keep them, and the rest becomes a spare buffer.
     If they don't fit: cut "wants" (non-essential) first, by up to 50%,
     then trim everything evenly until it fits.
  5. Turn it into limits per category, a daily allowance and tips.
"""
import math

WEEKS_PER_MONTH = 52 / 12      # 4.33
DAYS_IN = {"weekly": 7, "monthly": 30.44}
MIN_HISTORY_DAYS = 14           # avoid huge guesses from just a few days of data
MAX_WANTS_CUT = 0.5             # cut wants by at most 50% before touching needs

# Used when a new user has no spending history yet (share of flexible money)
DEFAULT_WEIGHTS = {
    "food": 30, "groceries": 12, "transport": 15, "health": 8, "education": 8,
    "shopping": 10, "entertainment": 8, "bills": 5, "other": 6, "rent": 0,
}
CUSTOM_WEIGHT = 5


def to_period(amount: float, frequency: str, period: str) -> float:
    if frequency == period:
        return amount
    if frequency == "monthly" and period == "weekly":
        return amount / WEEKS_PER_MONTH
    return amount * WEEKS_PER_MONTH  # weekly bill in a monthly plan


def round_down(x: float, step: int = 10) -> int:
    return int(math.floor(max(x, 0) / step) * step)


def money(x: float) -> str:
    return f"₹{round(x):,}"


def default_weight(name: str) -> int:
    n = name.lower()
    for key, w in DEFAULT_WEIGHTS.items():
        if key in n:
            return w
    return CUSTOM_WEIGHT


def build_plan(*, period, income, savings_goal, fixed_items, categories, history, history_days):
    """
    period        'weekly' | 'monthly'
    income        money coming in per period
    savings_goal  money to save per period
    fixed_items   [{name, amount, frequency, category_id}]
    categories    [{id, name, icon, color, is_essential}]
    history       {category_id or None: total spent in the history window}
    history_days  how many days the history covers
    """
    per = "week" if period == "weekly" else "month"
    income, requested_savings = float(income), float(savings_goal)
    tips = []

    # 1. Fixed bills
    fixed = [
        {**f, "amount_in_period": round(to_period(float(f["amount"]), f["frequency"], period))}
        for f in fixed_items
    ]
    fixed_total = sum(f["amount_in_period"] for f in fixed)
    fixed_cat_ids = {f["category_id"] for f in fixed if f.get("category_id")}

    # 2. Money left to spend
    after_bills = income - fixed_total
    savings = requested_savings
    status = "comfortable"
    if after_bills <= 0:
        status = "impossible"
        savings = 0
        tips.append(f"Your fixed bills ({money(fixed_total)}) use up all your income. "
                    "Look for a bill you can lower, or add another source of income.")
    elif savings > after_bills * 0.9:
        savings = round_down(after_bills * 0.3, 50)
        status = "adjusted"
        tips.append(f"Saving {money(requested_savings)} a {per} isn't possible after bills. "
                    f"We set a realistic goal of {money(savings)}. Raise it as you cut spending.")
    available = max(after_bills - savings, 0)

    # 3. Recent habits, scaled to one period
    flex_cats = [c for c in categories if c["id"] not in fixed_cat_ids]
    scale = DAYS_IN[period] / max(history_days, MIN_HISTORY_DAYS)
    habit = {c["id"]: history.get(c["id"], 0) * scale for c in flex_cats}
    other = next((c for c in flex_cats if c["name"].lower() == "other"), None)
    if other and history.get(None):
        habit[other["id"]] += history[None] * scale  # uncategorised spending counts as "Other"
    habit_total = sum(habit.values())

    # 4. Fit habits into the money available
    limits = {}
    if available <= 0:
        limits = {cid: 0 for cid in habit}
    elif habit_total == 0:
        # No history yet: share 90% using sensible defaults, keep 10% spare
        weights = {c["id"]: default_weight(c["name"]) for c in flex_cats}
        total_w = sum(weights.values()) or 1
        limits = {cid: available * 0.9 * w / total_w for cid, w in weights.items()}
        tips.append("This first plan uses typical spending patterns. "
                    "Keep adding expenses and your next plan will match your real habits.")
    elif habit_total <= available:
        limits = dict(habit)
    else:
        if status == "comfortable":
            status = "tight"
        shortfall = habit_total - available
        wants = {cid for cid in habit if not next(c for c in flex_cats if c["id"] == cid)["is_essential"]}
        wants_total = sum(habit[c] for c in wants)
        cut = min(shortfall, wants_total * MAX_WANTS_CUT)
        limits = dict(habit)
        if wants_total:
            for cid in wants:
                limits[cid] = habit[cid] * (1 - cut / wants_total)
        remaining = sum(limits.values())
        if remaining > available:
            factor = available / remaining
            limits = {cid: v * factor for cid, v in limits.items()}

    limits = {cid: round_down(v) for cid, v in limits.items()}
    flexible_total = sum(limits.values())
    buffer = round_down(available - flexible_total)

    plan_categories = []
    for c in flex_cats:
        lim, typ = limits.get(c["id"], 0), round(habit.get(c["id"], 0))
        if lim <= 0 and typ <= 0:
            continue
        plan_categories.append({
            "category_id": c["id"], "name": c["name"], "icon": c["icon"], "color": c["color"],
            "is_essential": c["is_essential"], "limit": lim, "typical": typ,
        })
    plan_categories.sort(key=lambda x: -x["limit"])

    # 5. Tips
    for pc in plan_categories if status != "impossible" else []:
        if pc["typical"] >= 100 and pc["limit"] < pc["typical"] * 0.9:
            tips.append(f"Cut {pc['name']} from about {money(pc['typical'])} to {money(pc['limit'])} a {per}.")
    if buffer >= 100 and status != "impossible":
        tips.append(f"You'll have {money(buffer)} spare. Move it to savings to reach your goal faster.")
    savings_rate = round(savings / income * 100, 1) if income else 0
    if status != "impossible":
        if savings_rate >= 20:
            tips.append(f"Great job! You're saving {savings_rate:g}% of your income.")
        elif savings_rate < 10:
            tips.append(f"Try to save at least 10% of your income ({money(income * 0.1)} a {per}).")
    if plan_categories and plan_categories[0]["limit"] > 0:
        top = plan_categories[0]
        tips.append(f"{top['icon']} {top['name']} is your biggest flexible expense. Small savings here add up fastest.")

    spendable = flexible_total + buffer
    return {
        "period": period,
        "income": round(income),
        "requested_savings": round(requested_savings),
        "savings_goal": round(savings),
        "savings_rate": savings_rate,
        "status": status,
        "fixed": [{"name": f["name"], "amount": f["amount_in_period"], "category_id": f.get("category_id")} for f in fixed],
        "fixed_total": round(fixed_total),
        "fixed_category_ids": sorted(fixed_cat_ids),
        "flexible_total": flexible_total,
        "buffer": buffer,
        "daily_allowance": round_down(spendable / DAYS_IN[period], 1),
        "weekly_allowance": round_down(spendable / WEEKS_PER_MONTH, 1) if period == "monthly" else spendable,
        "categories": plan_categories,
        "tips": tips[:6],
        "based_on_days": history_days,
    }
