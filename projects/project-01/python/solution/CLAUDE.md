# CLAUDE.md -- Quick Reference for Claude Code

## Project Overview

This is a Python 3.12 + FastAPI knowledge-base service. The codebase has four layers: routers (HTTP), services (business logic), persistence (filesystem), and schemas (Pydantic).

## Build & Run

```bash
uv sync                              # Install dependencies
uv run tox -e unit                   # Run pytest unit tests
uv run tox -e e2e                    # Run Robot Framework e2e tests
uv run uvicorn kb.app:app --reload   # Launch the service on :8000
bash init.sh                         # Full install + unit + e2e gate
```

## Key Files

| File                                  | Purpose                                            |
|---------------------------------------|----------------------------------------------------|
| `src/kb/app.py`                       | FastAPI app factory + uvicorn entrypoint           |
| `src/kb/routers/health.py`            | `GET /healthz`                                     |
| `src/kb/routers/documents.py`         | `GET /documents`                                   |
| `src/kb/routers/qa.py`                | `POST /ask`                                        |
| `src/kb/services/persistence.py`      | Filesystem owner: `documents/`, `index/`           |
| `src/kb/services/document_service.py` | Listing and writing documents                      |
| `src/kb/services/qa_service.py`       | Deterministic mock Q&A with citation fallback      |
| `src/kb/schemas.py`                   | Pydantic models (Document, AskRequest, QaAnswer)   |
| `feature_list.json`                   | Feature tracking with pass/fail status             |

## Architecture Rules

- Routers never touch the filesystem.
- Services never import `fastapi`.
- Only `persistence.py` imports `pathlib`/`os`.
- All HTTP I/O bodies are Pydantic models from `schemas.py`.

## How to Add a Feature

1. Define a request/response schema in `src/kb/schemas.py`.
2. Add the business logic in a service under `src/kb/services/`.
3. Wire the router under `src/kb/routers/`.
4. Add a pytest unit test in `tests/unit/`.
5. Add a Robot e2e test in `tests/e2e/`.
6. Update `feature_list.json` with the actual verification output.

## Testing

```bash
uv run pytest tests/unit -v          # All unit tests
uv run robot tests/e2e               # All e2e tests
uv run tox                           # Both via tox
```
