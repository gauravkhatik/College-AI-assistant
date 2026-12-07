from types import SimpleNamespace

import httpx
import pytest

from app.core.config import settings
from fastapi import HTTPException
from app.models import Category, Document, DocumentChunk
from app.rag import answer as answer_service
from app.rag import retrieval as retrieval_service
from app.rag.answer import ABSTENTION
from app.database.session import get_db


def test_retrieval_returns_only_above_threshold_chunks(client, monkeypatch):
    monkeypatch.setattr(retrieval_service, "embed_texts", lambda texts: [[1.0] + [0.0] * 383])
    monkeypatch.setattr(settings, "similarity_threshold", 0.5)
    session_generator = client.app.dependency_overrides[get_db]()
    db = next(session_generator)
    category = db.query(Category).first()
    document = Document(
        filename="student-guide.pdf",
        stored_filename="student-guide.pdf",
        content_hash="b" * 64,
        category_id=category.id,
        status="processed",
    )
    db.add(document)
    db.flush()
    db.add_all(
        [
            DocumentChunk(document_id=document.id, page_number=2, chunk_index=0, text="Relevant policy text", embedding=[1.0] + [0.0] * 383),
            DocumentChunk(document_id=document.id, page_number=3, chunk_index=1, text="Unrelated policy text", embedding=[0.0, 1.0] + [0.0] * 382),
        ]
    )
    db.commit()
    matches = retrieval_service.retrieve_context(db, "question")
    assert len(matches) == 1
    assert matches[0][0].page_number == 2
    assert matches[0][2] == 1.0
    session_generator.close()


def test_answer_requires_valid_source_citation(monkeypatch):
    monkeypatch.setattr(settings, "groq_api_key", "test-key")
    monkeypatch.setattr(settings, "groq_model", "openai/gpt-oss-20b")
    chunk = SimpleNamespace(page_number=4, text="Attendance information.")
    document = SimpleNamespace(filename="rules.pdf", category=SimpleNamespace(name="College Rules"))
    matches = [(chunk, document, 0.9)]
    request_data = {}

    def fake_post(url, headers, json, timeout):
        request_data.update(url=url, headers=headers, json=json, timeout=timeout)
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "Attendance is required. [Source 1]"}}]},
            request=httpx.Request("POST", url),
        )

    monkeypatch.setattr(answer_service.httpx, "post", fake_post)
    assert answer_service.generate_answer("attendance?", matches) == "Attendance is required. [Source 1]"
    assert request_data["url"] == "https://api.groq.com/openai/v1/chat/completions"
    assert request_data["headers"]["Authorization"] == "Bearer test-key"
    assert request_data["json"]["model"] == "openai/gpt-oss-20b"
    assert "SOURCE PASSAGES" in request_data["json"]["messages"][1]["content"]

    monkeypatch.setattr(
        answer_service.httpx,
        "post",
        lambda *args, **kwargs: httpx.Response(
            200,
            json={"choices": [{"message": {"content": "The fee is $10,000. [Source 2]"}}]},
            request=httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions"),
        ),
    )
    assert answer_service.generate_answer("What is the fee?", matches) == ABSTENTION


def test_groq_api_error_is_actionable_without_exposing_key(monkeypatch):
    api_key = "private-test-key"
    monkeypatch.setattr(settings, "groq_api_key", api_key)
    response = httpx.Response(
        403,
        json={"error": {"message": "Invalid API key: " + api_key}},
        request=httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions"),
    )
    monkeypatch.setattr(answer_service.httpx, "post", lambda *args, **kwargs: response)

    with pytest.raises(HTTPException) as error:
        answer_service.generate_answer(
            "Question?",
            [(SimpleNamespace(page_number=1, text="Support."), SimpleNamespace(filename="rules.pdf"), 0.9)],
        )
    assert error.value.status_code == 502
    assert "Invalid API key" in error.value.detail
    assert api_key not in error.value.detail
