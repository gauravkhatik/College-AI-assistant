from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_admin
from app.core.config import settings
from app.database.session import get_db
from app.models import Category, Document, User
from app.schemas.api import CategoryCreate, CategoryOut, DocumentOut
from app.services.documents import ingest_pdf, process_document

router = APIRouter(prefix="/documents", tags=["documents"])


@router.get("/categories", response_model=list[CategoryOut])
def categories(db: Session = Depends(get_db), user: User = Depends(require_admin)):
    return db.query(Category).order_by(Category.name).all()


@router.post("/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(payload: CategoryCreate, db: Session = Depends(get_db), user: User = Depends(require_admin)):
    name = payload.name.strip()
    if db.query(Category).filter(Category.name.ilike(name)).first():
        raise HTTPException(status_code=409, detail="Category already exists")
    category = Category(name=name)
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, db: Session = Depends(get_db), user: User = Depends(require_admin)):
    category = db.query(Category).filter(Category.id == category_id).first()
    if category is None:
        raise HTTPException(status_code=404, detail="Category not found")
    if db.query(Document).filter(Document.category_id == category_id).first():
        raise HTTPException(status_code=409, detail="Move or delete category documents before removing this category")
    db.delete(category)
    db.commit()


@router.post("/upload", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
def upload(
    category_id: int = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_admin),
):
    return ingest_pdf(db, file, category_id, user.id)


@router.get("", response_model=list[DocumentOut])
def list_documents(db: Session = Depends(get_db), user: User = Depends(require_admin)):
    return db.query(Document).options(joinedload(Document.category)).order_by(Document.created_at.desc()).all()


@router.get("/{document_id}", response_model=DocumentOut)
def get_document(document_id: int, db: Session = Depends(get_db), user: User = Depends(require_admin)):
    document = db.query(Document).options(joinedload(Document.category)).filter(Document.id == document_id).first()
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(document_id: int, db: Session = Depends(get_db), user: User = Depends(require_admin)):
    document = db.query(Document).filter(Document.id == document_id).first()
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    file_path = Path(settings.upload_dir) / document.stored_filename
    db.delete(document)
    db.commit()
    if file_path.exists():
        file_path.unlink()


@router.post("/{document_id}/reprocess", response_model=DocumentOut)
def reprocess(document_id: int, db: Session = Depends(get_db), user: User = Depends(require_admin)):
    document = db.query(Document).options(joinedload(Document.category)).filter(Document.id == document_id).first()
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    path = Path(settings.upload_dir) / document.stored_filename
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Original PDF is missing from storage")
    process_document(db, document, path)
    db.refresh(document)
    return document
