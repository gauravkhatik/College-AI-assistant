from collections import Counter

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.database.session import get_db
from app.models import Category, ChatMessage, Conversation, Document, User
from app.schemas.api import DashboardStats

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/dashboard/stats", response_model=DashboardStats)
def dashboard_stats(db: Session = Depends(get_db), user: User = Depends(require_admin)):
    questions = db.query(ChatMessage.content).filter(ChatMessage.role == "user").all()
    popular = Counter(row[0].strip() for row in questions if row[0].strip())
    return {
        "total_documents": db.query(func.count(Document.id)).scalar() or 0,
        "total_categories": db.query(func.count(Category.id)).scalar() or 0,
        "processed_documents": db.query(func.count(Document.id)).filter(Document.status == "processed").scalar() or 0,
        "failed_documents": db.query(func.count(Document.id)).filter(Document.status == "failed").scalar() or 0,
        "total_questions": len(questions),
        "popular_questions": [{"question": question, "count": count} for question, count in popular.most_common(5)],
    }
