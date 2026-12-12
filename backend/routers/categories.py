from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import Category, User
from schemas import CategoryCreate, CategoryOut

router = APIRouter(prefix="/categories", tags=["Categories"])


def visible_to(user: User):
    """Default categories + the user's own custom ones."""
    return or_(Category.user_id.is_(None), Category.user_id == user.id)


@router.get("", response_model=list[CategoryOut])
def list_categories(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    stmt = (
        select(Category)
        .where(visible_to(user))
        .order_by(Category.user_id.is_(None).desc(), Category.name)  # defaults first
    )
    return db.scalars(stmt).all()


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(data: CategoryCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    name = data.name.strip()
    duplicate = db.scalar(
        select(Category).where(visible_to(user), func.lower(Category.name) == name.lower())
    )
    if duplicate:
        raise HTTPException(status.HTTP_409_CONFLICT, f"A category called '{name}' already exists.")
    category = Category(user_id=user.id, name=name, icon=data.icon, color=data.color, is_essential=data.is_essential)
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    category = db.get(Category, category_id)
    if category is None or (category.user_id is not None and category.user_id != user.id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Category not found.")
    if category.user_id is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Default categories can't be deleted.")
    # Expenses in this category stay, but become uncategorised (ON DELETE SET NULL)
    db.delete(category)
    db.commit()
