import logging
import re
from typing import List, Tuple

import httpx
from fastapi import HTTPException

from app.core.config import settings
from app.models import Document, DocumentChunk

ABSTENTION = "I couldn't find this information in the available college documents. Please contact the college administration for confirmation."
logger = logging.getLogger(__name__)


def generate_answer(question: str, matches: List[Tuple[DocumentChunk, Document, float]]) -> str:
    if not matches:
        return ABSTENTION
    if not settings.groq_api_key:
        raise HTTPException(status_code=503, detail="AI answering is not configured. Set GROQ_API_KEY on the server.")
    context = "\n\n".join(
        "[Source {0}: {1}, page {2}]\n{3}".format(i, document.filename, chunk.page_number, chunk.text)
        for i, (chunk, document, _) in enumerate(matches, start=1)
    )
    system_prompt = (
        "You are a college information assistant. Answer only using the supplied source passages. "
        "If they do not explicitly support the answer, reply exactly with this sentence: "
        + ABSTENTION
        + " Do not infer missing fees, dates, eligibility, policies, or schedules. "
        "Keep the answer concise and use inline citations like [Source 1]."
    )
    user_prompt = (
        "SOURCE PASSAGES:\n"
        + context
        + "\n\nSTUDENT QUESTION:\n"
        + question
    )
    try:
        response = httpx.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": "Bearer " + settings.groq_api_key},
            json={
                "model": settings.groq_model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            },
            timeout=60.0,
        )
        response.raise_for_status()
        payload = response.json()
        if not isinstance(payload, dict):
            raise ValueError("The provider returned an invalid completion")
        choices = payload.get("choices")
        if not isinstance(choices, list) or not choices:
            raise ValueError("The provider returned no completion choices")
        choice = choices[0]
        if not isinstance(choice, dict):
            raise ValueError("The provider returned an invalid completion choice")
        message = choice.get("message")
        if not isinstance(message, dict) or not isinstance(message.get("content"), str):
            raise ValueError("The provider returned an invalid completion")
        answer = message["content"].strip()
    except httpx.HTTPStatusError as exc:
        try:
            body = exc.response.json()
        except ValueError:
            body = {}
        error = body.get("error", {}) if isinstance(body, dict) else {}
        message = (
            error.get("message", "The provider rejected the request")
            if isinstance(error, dict)
            else "The provider rejected the request"
        )
        message = str(message).replace(settings.groq_api_key, "[redacted]")[:300]
        logger.error("Groq API error: status=%s", exc.response.status_code)
        raise HTTPException(
            status_code=502,
            detail="Groq API error (HTTP {}): {} Check the API key, model access, and quota.".format(
                exc.response.status_code, message
            ),
        ) from None
    except httpx.RequestError as exc:
        logger.error("Groq request failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=502,
            detail="Could not reach Groq ({}). Check the backend network and API configuration.".format(
                type(exc).__name__
            ),
        ) from None
    except (ValueError, TypeError, KeyError, IndexError) as exc:
        logger.error("Invalid Groq response: %s", type(exc).__name__)
        raise HTTPException(status_code=502, detail="Groq returned an invalid completion response.") from None
    if not answer:
        raise HTTPException(status_code=502, detail="The AI provider returned an empty answer")
    if answer == ABSTENTION:
        return answer
    valid_sources = set(range(1, len(matches) + 1))
    cited_sources = [int(source) for source in re.findall(r"\[Source\s+(\d+)\]", answer, flags=re.IGNORECASE)]
    if not cited_sources or any(source not in valid_sources for source in cited_sources):
        return ABSTENTION
    return answer
