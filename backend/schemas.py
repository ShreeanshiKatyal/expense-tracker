"""Shapes of the data the API accepts and returns (validated by Pydantic)."""
from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, computed_field


# ---------- Auth ----------
class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- Categories ----------
class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    icon: str = Field(default="📦", max_length=10)
    color: str = Field(default="#6B7280", pattern=r"^#[0-9A-Fa-f]{6}$")
    is_essential: bool = False


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    icon: str
    color: str
    is_essential: bool
    user_id: int | None = Field(default=None, exclude=True)

    @computed_field
    @property
    def is_default(self) -> bool:
        return self.user_id is None


# ---------- Expenses ----------
class ExpenseCreate(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    expense_date: date = Field(default_factory=date.today)
    category_id: int | None = None
    description: str | None = Field(default=None, max_length=500)
    merchant: str | None = Field(default=None, max_length=200)


class ExpenseUpdate(BaseModel):
    amount: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    expense_date: date | None = None
    category_id: int | None = None
    description: str | None = Field(default=None, max_length=500)
    merchant: str | None = Field(default=None, max_length=200)


class ExpenseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    amount: float
    expense_date: date
    category_id: int | None
    category_name: str | None
    category_icon: str | None
    category_color: str | None
    description: str | None
    merchant: str | None
    receipt_image_url: str | None


# ---------- Dashboard summary ----------
class CategoryTotal(BaseModel):
    category_id: int | None
    name: str
    icon: str
    color: str
    total: float
    count: int
    percent: float


class DayTotal(BaseModel):
    date: date
    total: float


class SummaryOut(BaseModel):
    start_date: date
    end_date: date
    total: float
    count: int
    by_category: list[CategoryTotal]
    by_day: list[DayTotal]


# ---------- Budget planner ----------
class FixedExpenseIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    amount: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    frequency: Literal["weekly", "monthly"] = "monthly"
    category_id: int | None = None


class FixedExpenseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    amount: float
    frequency: str
    category_id: int | None


class BudgetRequest(BaseModel):
    period: Literal["weekly", "monthly"]
    income: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    savings_goal: Decimal = Field(default=0, ge=0, max_digits=12, decimal_places=2)
