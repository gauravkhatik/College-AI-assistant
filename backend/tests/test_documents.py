from io import BytesIO

import pytest
from fastapi import HTTPException
from starlette.datastructures import UploadFile

from app.core.config import settings
from app.database.session import get_db
from app.models import Category, DocumentChunk, User
from app.services import documents as document_service


class MockPage:
    def __init__(self, value):
        self.value = value

    def extract_text(self):
        return self.value


def test_upload_extracts_pages_stores_embeddings_and_blocks_duplicates(client, monkeypatch, tmp_path):
    contents = b"%PDF-1.4 test fixture"
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))
    monkeypatch.setattr(
        document_service,
        "PdfReader",
        lambda path: type("Reader", (), {"pages": [MockPage("Admission requirements are listed here."), MockPage("Office hours are listed here.")]})(),
    )
    monkeypatch.setattr(document_service, "embed_texts", lambda texts: [[1.0] + [0.0] * 383 for _ in texts])

    session_generator = client.app.dependency_overrides[get_db]()
    db = next(session_generator)
    category = db.query(Category).first()
    user = User(email="admin@example.edu", full_name="Admin", hashed_password="unused", role="admin")
    db.add(user)
    db.commit()
    db.refresh(user)

    uploaded = document_service.ingest_pdf(
        db,
        UploadFile(filename="college-guide.pdf", file=BytesIO(contents)),
        category.id,
        user.id,
    )
    chunks = db.query(DocumentChunk).filter(DocumentChunk.document_id == uploaded.id).order_by(DocumentChunk.page_number).all()
    assert uploaded.status == "processed"
    assert uploaded.page_count == 2
    assert [chunk.page_number for chunk in chunks] == [1, 2]
    assert chunks[0].embedding[0] == 1.0
    with pytest.raises(HTTPException) as duplicate:
        document_service.ingest_pdf(
            db,
            UploadFile(filename="college-guide.pdf", file=BytesIO(contents)),
            category.id,
            user.id,
        )
    assert duplicate.value.status_code == 409
    session_generator.close()


def test_non_pdf_upload_is_rejected(client):
    session_generator = client.app.dependency_overrides[get_db]()
    db = next(session_generator)
    with pytest.raises(HTTPException) as invalid:
        document_service.ingest_pdf(
            db,
            UploadFile(filename="notes.txt", file=BytesIO(b"not a pdf")),
            1,
            1,
        )
    assert invalid.value.status_code == 400
    session_generator.close()
