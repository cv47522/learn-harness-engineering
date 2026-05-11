# Architecture -- Project 01 (Python)

This service has four strict layers. The agent must respect these boundaries; the `init.sh` gate and the Definition of Done in `AGENTS.md` exist to catch boundary violations.

## Flow

```
HTTP request
   |
   v
src/kb/routers/                 (parse request -> call service -> return schema)
   |
   v
src/kb/services/                (business logic; no fastapi imports)
   |
   v
src/kb/services/persistence.py  (only layer that touches the filesystem)
   |
   v
${KB_DATA_DIR:-~/.kb/data}/{documents,index}/
```

## Layer Rules

### Routers (`src/kb/routers/`)
- May import `fastapi`.
- May import from `kb.schemas`.
- May NOT import `kb.services.persistence` directly. Pull services off `request.app.state` so the app factory keeps wiring in one place.
- May NOT call `open()`, `pathlib`, or `os` for I/O.

### Services (`src/kb/services/`)
- May NOT import `fastapi`.
- Take `Persistence` (and other services) via constructor injection.
- Pure Python; trivially unit-testable with `tmp_path`.

### Persistence (`src/kb/services/persistence.py`)
- The ONLY module that imports `pathlib` / `os` for I/O.
- Owns the directory layout: `root/documents/`, `root/index/`.
- `ensure()` is idempotent so `app.py` can call it on every boot.

### Schemas (`src/kb/schemas.py`)
- Pydantic v2 BaseModels only.
- Shared by routers (request/response shapes) and services (return types).
- No behavior, no I/O.

## Worked Example: `POST /ask`

1. Client sends `POST /ask` with JSON `{"question": "what is harness?"}`.
2. FastAPI deserializes the body into `AskRequest` (`schemas.py`) and routes to `routers/qa.py::ask`.
3. `ask` reads `QaService` off `request.app.state.qa_service` and calls `qa_service.ask(body.question)`.
4. `QaService.ask` calls `DocumentService.list_all()`.
5. `DocumentService.list_all` reads `*.json` files from `persistence.documents_dir`.
6. `Persistence.documents_dir` returns `root / "documents"` -- the only `pathlib` call in this request flow.
7. If documents exist, `QaService` cites the first one; otherwise it returns a single `<no documents available>` citation.
8. `QaAnswer` (Pydantic) is returned. FastAPI serializes it to JSON.

If any of these steps reaches outside its layer (e.g. a router calling `pathlib`, or a service importing `fastapi`), it is a layer-boundary violation and the harness expects the agent to fix it.
