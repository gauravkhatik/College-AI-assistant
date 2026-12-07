from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import require_student
from app.database.session import get_db
from app.models import ChatMessage, Conversation, User
from app.rag.answer import generate_answer
from app.rag.retrieval import retrieve_context
from app.schemas.api import AskRequest, ConversationDetail, ConversationOut, MessageOut

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/ask", response_model=MessageOut, status_code=status.HTTP_201_CREATED)
def ask(payload: AskRequest, db: Session = Depends(get_db), user: User = Depends(require_student)):
    if payload.conversation_id:
        conversation = db.query(Conversation).filter(
            Conversation.id == payload.conversation_id, Conversation.user_id == user.id
        ).first()
        if conversation is None:
            raise HTTPException(status_code=404, detail="Conversation not found")
    else:
        conversation = Conversation(user_id=user.id, title=payload.question.strip()[:70])
        db.add(conversation)
        db.flush()
    matches = retrieve_context(db, payload.question.strip())
    answer = generate_answer(payload.question.strip(), matches)
    citations = []
    seen = set()
    for chunk, document, score in matches:
        key = (document.id, chunk.page_number)
        if key in seen:
            continue
        seen.add(key)
        citations.append(
            {
                "document_id": document.id,
                "filename": document.filename,
                "page_number": chunk.page_number,
                "category": document.category.name,
                "excerpt": chunk.text[:320],
            }
        )
    db.add(ChatMessage(conversation_id=conversation.id, role="user", content=payload.question.strip(), sources=[]))
    response = ChatMessage(conversation_id=conversation.id, role="assistant", content=answer, sources=citations)
    db.add(response)
    conversation.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(response)
    return response


@router.get("/conversations", response_model=list[ConversationOut])
def conversations(db: Session = Depends(get_db), user: User = Depends(require_student)):
    return db.query(Conversation).filter(Conversation.user_id == user.id).order_by(Conversation.updated_at.desc()).all()


@router.get("/conversations/{conversation_id}", response_model=ConversationDetail)
def get_conversation(conversation_id: int, db: Session = Depends(get_db), user: User = Depends(require_student)):
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id, Conversation.user_id == user.id
    ).first()
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(conversation_id: int, db: Session = Depends(get_db), user: User = Depends(require_student)):
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id, Conversation.user_id == user.id
    ).first()
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    db.delete(conversation)
    db.commit()
