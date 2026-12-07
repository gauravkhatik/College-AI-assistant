import hashlib
import re
import uuid
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, UploadFile
from pypdf import PdfReader
from sqlalchemy.orm import Session
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.core.config import settings
from app.models import Category, Document, DocumentChunk
from app.rag.embeddings import embed_texts

SPLITTER = RecursiveCharacterTextSplitter(chunk_size=900, chunk_overlap=140, add_start_index=True)


def safe_filename(name: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]+", "_", Path(name).name).strip("._")[:200] or "document.pdf"


def ingest_pdf(db: Session, upload: UploadFile, category_id: int, uploaded_by: int) -> Document:
    if not upload.filename or not upload.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files can be uploaded")
    category = db.query(Category).filter(Category.id == category_id).first()
    if category is None:
        raise HTTPException(status_code=404, detail="Document category not found")
    contents = upload.file.read(settings.max_upload_size_mb * 1024 * 1024 + 1)
    if len(contents) > settings.max_upload_size_mb * 1024 * 1024:
        raise HTTPException(status_code=413, detail="PDF exceeds the configured upload size limit")
    if not contents.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="The uploaded file is not a valid PDF")
    digest = hashlib.sha256(contents).hexdigest()
    if db.query(Document).filter(Document.content_hash == digest).first():
        raise HTTPException(status_code=409, detail="This PDF has already been uploaded")

    stored_name = "{}_{}".format(uuid.uuid4().hex, safe_filename(upload.filename))
    upload_path = Path(settings.upload_dir) / stored_name
    upload_path.parent.mkdir(parents=True, exist_ok=True)
    upload_path.write_bytes(contents)
    document = Document(
        filename=Path(upload.filename).name[:255],
        stored_filename=stored_name,
        content_hash=digest,
        category_id=category_id,
        status="processing",
        uploaded_by=uploaded_by,
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    process_document(db, document, upload_path)
    db.refresh(document)
    return document


def process_document(db: Session, document: Document, path: Optional[Path] = None) -> None:
    file_path = path or (Path(settings.upload_dir) / document.stored_filename)
    document.status = "processing"
    document.error_message = None
    db.query(DocumentChunk).filter(DocumentChunk.document_id == document.id).delete()
    db.commit()
    try:
        reader = PdfReader(str(file_path))
        pages = []
        for page_number, page in enumerate(reader.pages, start=1):
            text = (page.extract_text() or "").strip()
            if text:
                pages.append((page_number, text))
        document.page_count = len(reader.pages)
        if not pages:
            raise ValueError("No selectable text was found. Scanned PDFs require OCR before upload.")
        segments = []
        for page_number, text in pages:
            for chunk in SPLITTER.create_documents([text]):
                segments.append((page_number, chunk.page_content))
        vectors = embed_texts([text for _, text in segments])
        db.add_all(
            [
                DocumentChunk(document_id=document.id, page_number=page, chunk_index=index, text=text, embedding=vector)
                for index, ((page, text), vector) in enumerate(zip(segments, vectors))
            ]
        )
        document.status = "processed"
        document.error_message = None
        db.commit()
    except Exception as exc:
        db.rollback()
        document = db.query(Document).filter(Document.id == document.id).first()
        document.status = "failed"
        document.error_message = str(exc)[:1000]
        db.commit()
