"""Deterministic mock Q&A service."""
from __future__ import annotations

from kb.schemas import Citation, QaAnswer
from kb.services.document_service import DocumentService
from kb.services.persistence import Persistence

_FALLBACK_SOURCE = "<no documents available>"


class QaService:
    """Returns a deterministic stub answer with at least one citation."""

    def __init__(self, persistence: Persistence, document_service: DocumentService) -> None:
        self._persistence = persistence
        self._document_service = document_service

    def ask(self, question: str) -> QaAnswer:
        documents = self._document_service.list_all()
        if documents:
            first = documents[0]
            citation = Citation(source=first.id, snippet=first.body[:80])
        else:
            citation = Citation(source=_FALLBACK_SOURCE, snippet="")
        answer = f"Stub answer for: {question.strip()}"
        return QaAnswer(answer=answer, citations=[citation])
