"""Document listing router."""
from __future__ import annotations

from fastapi import APIRouter, Request

from kb.schemas import Document

router = APIRouter()


@router.get("/documents", response_model=list[Document])
def list_documents(request: Request) -> list[Document]:
    service = request.app.state.document_service
    return service.list_all()
