"""Pydantic schemas shared by routers and services."""
from __future__ import annotations

from pydantic import BaseModel, Field


class Document(BaseModel):
    """A document stored in the knowledge base."""
    id: str
    title: str
    body: str = ""


class Citation(BaseModel):
    """A citation pointing back to a source document."""
    source: str
    snippet: str = ""


class AskRequest(BaseModel):
    """Request body for POST /ask."""
    question: str = Field(min_length=1)


class QaAnswer(BaseModel):
    """Response body for POST /ask."""
    answer: str
    citations: list[Citation]
