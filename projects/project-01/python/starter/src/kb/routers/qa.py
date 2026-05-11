"""Q&A router."""
from __future__ import annotations

from fastapi import APIRouter, Request

from kb.schemas import AskRequest, QaAnswer

router = APIRouter()


@router.post("/ask", response_model=QaAnswer)
def ask(request: Request, body: AskRequest) -> QaAnswer:
    service = request.app.state.qa_service
    return service.ask(body.question)
