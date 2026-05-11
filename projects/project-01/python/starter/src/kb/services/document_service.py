"""Document storage and listing."""
from __future__ import annotations

import json

from kb.schemas import Document
from kb.services.persistence import Persistence


class DocumentService:
    """Lists and stores Document records as JSON files."""

    def __init__(self, persistence: Persistence) -> None:
        self._persistence = persistence

    def list_all(self) -> list[Document]:
        documents: list[Document] = []
        for path in sorted(self._persistence.documents_dir.glob("*.json")):
            raw = json.loads(path.read_text())
            documents.append(Document.model_validate(raw))
        return documents

    def add(self, document: Document) -> None:
        path = self._persistence.documents_dir / f"{document.id}.json"
        path.write_text(document.model_dump_json())
