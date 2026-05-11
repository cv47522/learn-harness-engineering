"""FastAPI app factory and uvicorn entrypoint."""
from __future__ import annotations

import os
from pathlib import Path

from fastapi import FastAPI

from kb.routers import documents as documents_router
from kb.routers import health as health_router
from kb.routers import qa as qa_router
from kb.services.document_service import DocumentService
from kb.services.persistence import Persistence
from kb.services.qa_service import QaService


def _default_data_dir() -> Path:
    override = os.environ.get("KB_DATA_DIR")
    if override:
        return Path(override)
    return Path.home() / ".kb" / "data"


def create_app() -> FastAPI:
    app = FastAPI(title="Knowledge Base", version="0.1.0")

    persistence = Persistence(_default_data_dir())
    persistence.ensure()
    document_service = DocumentService(persistence)
    qa_service = QaService(persistence, document_service)

    app.state.persistence = persistence
    app.state.document_service = document_service
    app.state.qa_service = qa_service

    app.include_router(health_router.router)
    app.include_router(documents_router.router)
    app.include_router(qa_router.router)
    return app


app = create_app()


def main() -> None:
    import uvicorn

    uvicorn.run("kb.app:app", host="127.0.0.1", port=8000, reload=False)


if __name__ == "__main__":
    main()
