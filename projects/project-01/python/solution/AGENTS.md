# AGENTS.md -- Project 01 (Python): Baseline vs Minimal Harness

## Startup Rules

Before writing any code, complete these steps in order:

1. **Read this file completely.** It defines the boundaries and conventions for this project.
2. **Read `docs/ARCHITECTURE.md`** to understand the FastAPI layer structure.
3. **Run `bash init.sh`** to verify the project builds cleanly. If it fails, fix the failure before proceeding.
4. **Read `feature_list.json`** to see the current state of all features.

## FastAPI Layer Boundaries

This project has four strict layers. Code must respect these boundaries:

### Routers (`src/kb/routers/`)
- Parse the HTTP request, call a service, return a Pydantic schema.
- Never read or write the filesystem.
- Never contain business logic beyond request shape mapping.

### Services (`src/kb/services/`)
- Pure Python business logic. Never import `fastapi`.
- Accept dependencies (e.g., `Persistence`) via constructor injection.
- May import from `kb.schemas`.

### Persistence (`src/kb/services/persistence.py`)
- The ONLY module that imports `pathlib` or `os` for filesystem access.
- Owns the on-disk layout under `${KB_DATA_DIR:-~/.kb/data}`.

### Schemas (`src/kb/schemas.py`)
- Pydantic v2 models shared between routers and services.
- Pure data, no behavior.

## Conventions

- Python 3.12. Type hints required on every function signature.
- No `print()` outside the CLI entrypoint in `app.py`.
- All filesystem I/O lives in `persistence.py`.
- Named exports only; no wildcard imports.
- `ruff check` must be clean before a feature is marked `pass`.

## Verification Commands

- Unit tests: `uv run tox -e unit`
- End-to-end tests: `uv run tox -e e2e`
- Lint: `uv run ruff check src tests`
- Full init: `bash init.sh`

## Definition of Done

A feature is "done" when all of the following are true:

1. `uv run tox -e unit` passes.
2. `uv run tox -e e2e` passes.
3. `uv run ruff check src tests` is clean.
4. The feature appears in `feature_list.json` with status `"pass"` and evidence.
5. The code respects the FastAPI layer boundaries above.

## Working with the Feature List

The `feature_list.json` file is the source of truth for project progress:

- Each feature has a `status`: `"pass"`, `"fail"`, `"not-started"`.
- When a feature passes, update `status` to `"pass"` with the actual verification output as evidence.
- If a feature is blocked, set status to `"fail"` with a reason.
- Never delete features from the list.
