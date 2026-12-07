from pathlib import Path

from app.api import chat as chat_api
from app.core.config import settings
from app.core.security import create_access_token
from app.database.session import get_db
from app.models import Category, Document, DocumentChunk, User
from app.rag.answer import ABSTENTION


def register(client, email):
    response = client.post(
        "/api/auth/register",
        json={"email": email, "full_name": "Test Student", "password": "strong-password-123"},
    )
    assert response.status_code == 201
    return response.json()["access_token"]


def auth(token):
    return {"Authorization": "Bearer " + token}


def test_students_cannot_access_admin_document_apis(client):
    token = register(client, "student@example.edu")
    response = client.get("/api/documents", headers=auth(token))
    assert response.status_code == 403


def test_chat_refuses_without_sources_and_isolates_conversations(client, monkeypatch):
    monkeypatch.setattr(chat_api, "retrieve_context", lambda db, question: [])
    first_token = register(client, "first@example.edu")
    second_token = register(client, "second@example.edu")

    first_answer = client.post(
        "/api/chat/ask",
        headers=auth(first_token),
        json={"question": "What is the tuition fee?"},
    )
    assert first_answer.status_code == 201
    assert first_answer.json()["content"] == ABSTENTION
    conversation_id = first_answer.json()["conversation_id"]

    second_answer = client.post(
        "/api/chat/ask",
        headers=auth(second_token),
        json={"question": "What is the admission process?"},
    )
    assert second_answer.status_code == 201
    assert second_answer.json()["conversation_id"] != conversation_id
    assert client.get(
        "/api/chat/conversations/{}".format(conversation_id),
        headers=auth(second_token),
    ).status_code == 404


def test_register_never_grants_admin_role(client):
    token = register(client, "newstudent@example.edu")
    response = client.get("/api/auth/me", headers=auth(token))
    assert response.status_code == 200
    assert response.json()["role"] == "student"


def test_admin_delete_removes_document_chunks_and_original_file(client, monkeypatch, tmp_path):
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))
    session_generator = client.app.dependency_overrides[get_db]()
    db = next(session_generator)
    admin = User(email="admin@example.edu", full_name="Admin", hashed_password="unused", role="admin")
    db.add(admin)
    db.flush()
    category = db.query(Category).first()
    document = Document(
        filename="policy.pdf",
        stored_filename="stored-policy.pdf",
        content_hash="c" * 64,
        category_id=category.id,
        status="processed",
    )
    db.add(document)
    db.flush()
    db.add(DocumentChunk(document_id=document.id, page_number=1, chunk_index=0, text="Rule", embedding=[0.0] * 384))
    db.commit()
    document_id = document.id
    (tmp_path / document.stored_filename).write_bytes(b"%PDF-1.4")
    token = create_access_token(str(admin.id), admin.role)

    response = client.delete("/api/documents/{}".format(document_id), headers=auth(token))
    assert response.status_code == 204
    db.expire_all()
    assert db.query(Document).filter(Document.id == document_id).count() == 0
    assert db.query(DocumentChunk).filter(DocumentChunk.document_id == document_id).count() == 0
    assert not Path(tmp_path / "stored-policy.pdf").exists()
    session_generator.close()
