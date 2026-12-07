import math
from typing import List, Tuple

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import Document, DocumentChunk
from app.rag.embeddings import embed_texts


def _cosine(left, right) -> float:
    denominator = math.sqrt(sum(x * x for x in left)) * math.sqrt(sum(x * x for x in right))
    return sum(x * y for x, y in zip(left, right)) / denominator if denominator else 0.0


def retrieve_context(db: Session, question: str) -> List[Tuple[DocumentChunk, Document, float]]:
    query_vector = embed_texts([question])[0]
    base = db.query(DocumentChunk, Document).join(Document).filter(Document.status == "processed")
    if db.bind.dialect.name == "postgresql":
        distance = DocumentChunk.embedding.cosine_distance(query_vector)
        matches = base.add_columns(distance.label("distance")).order_by(distance).limit(settings.retrieval_limit).all()
        return [
            (chunk, document, max(0.0, min(1.0, 1.0 - float(distance_value))))
            for chunk, document, distance_value in matches
            if 1.0 - float(distance_value) >= settings.similarity_threshold
        ]
    scored = []
    for chunk, document in base.all():
        score = _cosine(chunk.embedding, query_vector)
        if score >= settings.similarity_threshold:
            scored.append((chunk, document, score))
    scored.sort(key=lambda result: result[2], reverse=True)
    return scored[: settings.retrieval_limit]
