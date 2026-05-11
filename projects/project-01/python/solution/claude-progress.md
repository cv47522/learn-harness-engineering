# claude-progress.md -- Session Log

## Project 01 (Python): Baseline vs Minimal Harness

### Session 1 -- 2026-05-11

**Duration**: ~45 minutes
**Goal**: Establish baseline FastAPI knowledge base with the minimal harness.

**What was done**:
- Verified uvicorn boots `kb.app` and `GET /healthz` returns `{"status":"ok"}`.
- Confirmed `GET /documents` returns `[]` on an empty data dir and lists documents dropped into `${KB_DATA_DIR}/documents/*.json`.
- Confirmed `POST /ask` returns a deterministic answer with at least one citation, including the `<no documents available>` fallback citation on an empty store.
- Verified `Persistence(root).ensure()` creates `documents/` and `index/` subdirectories.
- Wrote `AGENTS.md` (startup rules + FastAPI layer boundaries + Definition of Done).
- Wrote `docs/ARCHITECTURE.md` describing the four-layer FastAPI structure with the `POST /ask` worked example.
- Updated `feature_list.json`: all four features at `"pass"` with the actual `tox`/`pytest`/`robot` outputs as evidence.

**Decisions**:
- Constructor-injected `Persistence` into services so unit tests can use `tmp_path`.
- Default data directory is `~/.kb/data`, overridable via the `KB_DATA_DIR` env variable. e2e tests use `tempfile.mkdtemp`.
- `QaService` returns a deterministic stub answer and always emits at least one citation -- on empty stores the citation source is the literal `<no documents available>` -- so the e2e contract is stable regardless of seed state.

**Issues**: None.

**Next session**: Proceed to Project 02 (extend the service with import + detail view + indexing).
