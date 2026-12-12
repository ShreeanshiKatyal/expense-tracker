from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import Category, User
from receipt_parser import parse_receipt

router = APIRouter(prefix="/receipts", tags=["Bill scanning"])
MAX_BYTES = 10 * 1024 * 1024


@router.post("/scan")
async def scan_receipt(file: UploadFile = File(...), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Upload a photo of a bill. Returns a draft expense for the user to check."""
    data = await file.read()
    if not data:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The photo is empty.")
    if len(data) > MAX_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "That photo is too big (max 10 MB).")

    try:
        from ocr import read_lines
        lines = await run_in_threadpool(read_lines, data)
    except ImportError:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE,
                            "Bill scanning isn't installed. Run: pip install -r requirements.txt")
    except Exception:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Couldn't read that image. Try a clearer photo.")

    if not lines:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY,
                            "No text found. Try again with better light and the whole bill in view.")

    cats = [
        {"id": c.id, "name": c.name, "is_custom": c.user_id is not None}
        for c in db.scalars(select(Category).where(or_(Category.user_id.is_(None), Category.user_id == user.id)))
    ]
    return parse_receipt(lines, cats)
