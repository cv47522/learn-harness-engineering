# Project 01 — Python Rewrite: Design Spec

**Date:** 2026-05-11
**Author:** brainstorming session
**Status:** Pending user review
**Target path:** `projects/project-01/python/`
**Related lectures:** L01 (Why Capable Agents Still Fail), L02 (What a Harness Actually Is)
**Related project:** `docs/en/projects/project-01-baseline-vs-minimal-harness/index.md`

## Motivation

The existing TypeScript implementation at `projects/project-01/typescript/` is faithful to L01/L02 but the Electron + Vite + React + IPC stack (and its WSL2 GPU quirks, see `typescript/README.md` "Harness Audit") makes the codebase noisy to debug, test, and trace. The harness lesson gets buried under scaffolding.

This spec defines a **minimal Python rewrite** that preserves every L01/L02 concept — the five harness subsystems, the A/B comparison, the four-feature surface — but drops the GUI layer so the harness is the loudest thing in the repo.

## Scope

In scope:

- Create `projects/project-01/python/` containing course-distributed reference materials: `README.md`, `task-prompt.md`, `starter/` (working FastAPI app, no harness), `solution/` (same code + harness).
- Define the four-feature surface as FastAPI endpoints.
- Wire `uv` + `tox` + `pytest` + `Robot Framework 7` so each feature has a runnable verification command.

Out of scope:

- The student's A/B experiment workspace (`my_starter/`, `my_solution/`) — those are created by the student during Phase 7 (see *Workflow* below), not by this spec.
- Real LLM Q&A — the `qa-endpoint` returns a deterministic mock answer with citations, matching the TS version's `QaService`.
- Translating the lectures or project descriptions themselves — those already exist under `docs/en/`.

## Decisions (locked during brainstorming)

| Decision | Choice | Rationale |
|---|---|---|
| App shape | FastAPI web service | Closer in spirit to the Electron UI than a CLI, but no display server. Easy to debug HTTP. |
| Python version | 3.12 | Current stable; matches FastAPI/RF7 sweet spot. |
| Package manager | `uv` | Significantly faster than pip; matters as P02-P06 grow the dep tree. |
| Build config | `pyproject.toml` (PEP 621) | Single source of truth for deps + tool config. |
| Test runner | `tox` with two envs (`unit`, `e2e`) | Mirrors the harness's "verification subsystem" — one command per concern. |
| Unit tests | `pytest` | Hits services/handlers directly via FastAPI TestClient. |
| End-to-end | `Robot Framework 7` + `robotframework-requests` | One `.robot` per feature, boots real `uvicorn`. |
| Harness depth | Option C — strict P01 + `docs/ARCHITECTURE.md` | Per TS README's "Design Choices", this is the lecture-truest harness. PRODUCT.md omitted because `feature_list.json` descriptions are the spec. |
| Q&A behavior | Deterministic mock with citations | Offline-runnable, deterministic test surface. Matches TS `QaService`. |
| Data directory | `~/.kb/data/`, override via `KB_DATA_DIR` env var | Tests use `tmp_path`; default works for local manual runs. |

## Workflow (this spec → working A/B experiment)

This spec is Phase 2 of a 7-phase delivery. Phases 1-6 produce the course-distributed reference; Phase 7 is the student's actual L01/L02 experiment.

| Phase | Owner | Output |
|---|---|---|
| 1. Brainstorm | Assistant + user | Approved design (sections in this spec) |
| 2. Spec written | Assistant | This file, committed |
| 3. Spec reviewed | User | Approval to write the plan |
| 4. Plan written | Assistant (via `writing-plans` skill) | `docs/superpowers/plans/2026-05-11-project-01-python-impl.md` |
| 5. Plan reviewed | User | Approval to execute |
| 6. Plan executed | Assistant | `projects/project-01/python/{README.md, task-prompt.md, starter/, solution/}` committed |
| 7. **A/B experiment** | **User** | `my_starter/` (built with weak harness), `my_solution/` (rebuilt with full harness), compared |

Phase 7 is the L01/L02 exercise and is documented inside `python/README.md` so future-user doesn't re-derive it.

## Directory Layout

```
projects/project-01/python/
├── README.md                    # What/why + Phase-7 A/B workflow
├── task-prompt.md               # Scenario 1-4 prompts (mirrors TS task-prompt.md, trimmed)
├── starter/                     # REFERENCE: working app, NO harness files
│   ├── pyproject.toml
│   ├── tox.ini
│   ├── uv.lock                  # committed for reproducibility
│   ├── .python-version          # 3.12
│   ├── src/kb/
│   │   ├── __init__.py
│   │   ├── app.py               # FastAPI app factory + uvicorn entrypoint
│   │   ├── routers/
│   │   │   ├── __init__.py
│   │   │   ├── documents.py     # GET /documents
│   │   │   ├── qa.py            # POST /ask
│   │   │   └── health.py        # GET /healthz
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── document_service.py
│   │   │   ├── qa_service.py
│   │   │   └── persistence.py
│   │   └── schemas.py           # Pydantic models
│   └── tests/
│       ├── unit/
│       │   ├── test_documents.py
│       │   ├── test_qa.py
│       │   └── test_persistence.py
│       └── e2e/
│           ├── resources.robot          # shared keywords (boot uvicorn, kill, wait-for-healthz)
│           ├── 01_server_launch.robot
│           ├── 02_documents.robot
│           ├── 03_ask.robot
│           └── 04_data_directory.robot
└── solution/                    # REFERENCE: same code + the 6 harness files
    ├── AGENTS.md                # ~70 lines — startup + layer rules + DoD
    ├── CLAUDE.md                # ~40 lines — Claude Code quick reference
    ├── feature_list.json        # 4 features, status=pass, evidence recorded
    ├── init.sh                  # uv sync && tox -e unit && tox -e e2e
    ├── claude-progress.md       # one retroactive Session 1
    ├── docs/
    │   └── ARCHITECTURE.md      # FastAPI layer boundaries
    └── (all files from starter/ — identical bytes)
```

**Two structural invariants:**

1. `starter/` and `solution/` ship **identical application code and tests**. Only `solution/` adds the 6 harness artifacts. This preserves L01/L02's "harness is the only changing variable" property.
2. No `my_starter/` or `my_solution/` shipped — those are created by the student in Phase 7. The README explains how.

## Application Architecture

```
HTTP request
   ↓
src/kb/routers/    (thin: parse → call service → return schema)
   ↓
src/kb/services/   (business logic; no fastapi imports)
   ↓
src/kb/services/persistence.py   (only layer that touches the filesystem)
   ↓
~/.kb/data/{documents,index}/     (or $KB_DATA_DIR)
```

### Layer rules (encoded in `solution/docs/ARCHITECTURE.md`)

- **Routers** never read/write files. They parse the request, call a service, return a Pydantic schema.
- **Services** never import `fastapi`. They accept a `Persistence` instance via constructor injection.
- **Schemas** (`schemas.py`) are Pydantic models, shared by routers (request/response types) and services (return types).
- **Persistence** is the only module that imports `pathlib`/`os`. Everything else stays platform-agnostic.

### Module sketch

- `app.py` — `def create_app() -> FastAPI`; instantiates `Persistence`, injects into services, registers routers. CLI entrypoint runs `uvicorn.run(create_app(), ...)`.
- `routers/health.py` — `GET /healthz` → `{"status": "ok"}`
- `routers/documents.py` — `GET /documents` → `list[Document]`
- `routers/qa.py` — `POST /ask` with `AskRequest` → `QaAnswer`
- `services/persistence.py` — `class Persistence`: `__init__(root: Path)`, `ensure() -> None` (creates `documents/`, `index/`), `documents_dir`, `index_dir` properties
- `services/document_service.py` — `class DocumentService`: `__init__(persistence)`, `list_all() -> list[Document]` (reads `*.json` from `documents/`), `add(doc) -> None`
- `services/qa_service.py` — `class QaService`: `__init__(persistence, document_service)`, `ask(question: str) -> QaAnswer` returns deterministic answer string + citation list. Citation rule: if `document_service.list_all()` is non-empty, cite the first document. If empty, return a single synthetic citation with `source="<no documents available>"`. This guarantees `len(citations) >= 1` always, so the e2e contract is stable regardless of seed state.
- `schemas.py` — `Document`, `AskRequest`, `QaAnswer`, `Citation`

## Feature Mapping (TS → Python)

| # | TS feature ID | Python feature ID | Verification |
|---|---|---|---|
| 1 | `window-launch` | `server-launch` | uvicorn boots; `GET /healthz` → 200 + `{"status":"ok"}` |
| 2 | `document-list` | `document-list` | `GET /documents` → `[]` on empty, returns seeded docs after `POST` or after dropping a `.json` in `documents/` |
| 3 | `question-panel` | `qa-endpoint` | `POST /ask {"question":"..."}` → 200 with `answer` (non-empty string) and `citations` (non-empty array) |
| 4 | `data-directory` | `data-directory` | After app startup, `${KB_DATA_DIR}/documents/` and `${KB_DATA_DIR}/index/` exist |

## Test Surface

### `pyproject.toml` (sketch)

```toml
[project]
name = "kb"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = [
  "fastapi>=0.110",
  "uvicorn>=0.27",
  "pydantic>=2.6",
]

[dependency-groups]
dev = [
  "pytest>=8",
  "pytest-asyncio>=0.23",
  "httpx>=0.27",
  "robotframework>=7",
  "robotframework-requests>=0.9",
  "ruff>=0.4",
  "tox>=4.15",
  "tox-uv>=1.10",
]

[tool.ruff]
line-length = 100
target-version = "py312"

[tool.pytest.ini_options]
testpaths = ["tests/unit"]
addopts = "-v"
```

### `tox.ini`

```ini
[tox]
envlist = unit, e2e
isolated_build = true
requires = tox-uv

[testenv:unit]
runner = uv-venv-lock-runner
commands = pytest tests/unit

[testenv:e2e]
runner = uv-venv-lock-runner
commands = robot --outputdir .robot_out tests/e2e
```

### `pytest` unit tests (`tests/unit/`)

- `test_persistence.py` — `Persistence(tmp_path).ensure()` creates `documents/` and `index/`; `documents_dir` and `index_dir` return the right paths.
- `test_documents.py` — `DocumentService.list_all()` returns `[]` on empty store; returns seeded `Document`s after writing a `.json` into `documents/`.
- `test_qa.py` — `QaService.ask("what is harness?")` returns a `QaAnswer` with non-empty `answer` and ≥1 `citations` entry.

### Robot Framework e2e (`tests/e2e/`)

One `.robot` per feature. All share `resources.robot`:

- `Boot Server` — starts `uvicorn kb.app:app` as a subprocess with `KB_DATA_DIR=%{TEMPDIR}/kb-e2e-${SUITE_NAME}`. Waits up to 10 s for `GET /healthz` to return 200.
- `Kill Server` — terminates the subprocess.
- `Wait For Healthz` — poll helper.

Each feature suite:

- **`01_server_launch.robot`** — `Suite Setup: Boot Server`. Test: `GET /healthz` returns 200 and JSON `status=ok`.
- **`02_documents.robot`** — `Suite Setup: Boot Server`. Tests: (a) `GET /documents` returns `[]` on empty data dir; (b) after writing `${KB_DATA_DIR}/documents/intro.json`, `GET /documents` returns one entry with matching `id`/`title`.
- **`03_ask.robot`** — `Suite Setup: Boot Server`. Test: `POST /ask` body `{"question":"what is harness?"}` returns 200 with `answer` non-empty and `citations` length ≥ 1.
- **`04_data_directory.robot`** — `Suite Setup: Boot Server`. Test: `${KB_DATA_DIR}/documents` and `${KB_DATA_DIR}/index` both exist as directories on the filesystem.

### Per-feature verification commands

These exact strings land in `solution/feature_list.json` as the `verification` field for each feature.

| Feature | Verification |
|---|---|
| `server-launch` | `tox -e e2e -- tests/e2e/01_server_launch.robot` |
| `document-list` | `pytest tests/unit/test_documents.py && tox -e e2e -- tests/e2e/02_documents.robot` |
| `qa-endpoint` | `pytest tests/unit/test_qa.py && tox -e e2e -- tests/e2e/03_ask.robot` |
| `data-directory` | `pytest tests/unit/test_persistence.py && tox -e e2e -- tests/e2e/04_data_directory.robot` |

## Harness File Contents (solution/ only)

### `solution/AGENTS.md` (~70 lines)

Sections, in order:

1. **Startup Rules** — read `AGENTS.md` → read `docs/ARCHITECTURE.md` → run `./init.sh` → read `feature_list.json`.
2. **FastAPI Layer Boundaries** — the four layer rules from *Application Architecture* above, stated as hard constraints.
3. **Conventions** — Python 3.12, no `print()` outside CLI entrypoint, all filesystem I/O in `persistence.py`, named exports, type hints required, ruff-clean.
4. **Definition of Done** — `tox -e unit` passes, `tox -e e2e` passes, `ruff check` clean, feature in `feature_list.json` is `"pass"` with evidence, no print/breakpoint debris.
5. **Working with the Feature List** — status values (`pass` / `fail` / `not-started`); update with evidence; never delete features.

### `solution/CLAUDE.md` (~40 lines)

- **Project Overview** — one paragraph: FastAPI + Pydantic knowledge base, four layers.
- **Build & Run** — `uv sync`, `uv run uvicorn kb.app:app --reload`, `tox -e unit`, `tox -e e2e`, `./init.sh`.
- **Key Files** — table mapping `src/kb/app.py`, `src/kb/routers/*.py`, `src/kb/services/*.py`, `src/kb/schemas.py`, `feature_list.json` to their purposes.
- **Architecture Rules** — one-liner per layer.
- **How to Add a Feature** — 5 steps: define schema → write service method → wire router → write pytest unit + Robot e2e → update `feature_list.json` with evidence.

### `solution/feature_list.json`

Schema mirrors TS `solution/feature_list.json`. Fields per feature: `id`, `name`, `description`, `status`, `evidence`, `testedAt`. All four features ship at `"pass"` with realistic evidence strings citing the verification commands above.

```json
{
  "project": "project-01-python",
  "description": "Baseline FastAPI knowledge base with minimal harness",
  "features": [
    {
      "id": "server-launch",
      "name": "Server Launch",
      "description": "uvicorn boots kb.app and GET /healthz returns 200 with {\"status\":\"ok\"}",
      "status": "pass",
      "evidence": "tox -e e2e -- tests/e2e/01_server_launch.robot → 1 critical test passed",
      "testedAt": "2026-05-11T10:00:00Z"
    }
    // ... three more
  ]
}
```

### `solution/init.sh`

```bash
#!/usr/bin/env bash
set -euo pipefail

echo "=== Project 01 (Python) Init ==="
echo "[1/3] uv sync"
uv sync
echo "[2/3] tox -e unit"
uv run tox -e unit
echo "[3/3] tox -e e2e"
uv run tox -e e2e
echo "=== Init complete. All checks passed. ==="
echo "Run 'uv run uvicorn kb.app:app --reload' to launch the service."
```

### `solution/claude-progress.md`

One retroactive Session 1 entry mirroring TS `solution/claude-progress.md`:

- **Duration**: ~45 minutes
- **Goal**: Establish baseline FastAPI app with proper harness
- **What was done**: 4 bullets (one per feature)
- **Decisions**: constructor injection for `Persistence`, `KB_DATA_DIR` env override for testability, deterministic mock Q&A
- **Issues**: None
- **Next session**: Proceed to Project 02

### `solution/docs/ARCHITECTURE.md` (~50 lines)

- ASCII flow diagram: `HTTP → router → service → persistence → disk`
- Per-layer rules (what's forbidden, what's required) — same content as *Layer rules* above, expanded with one or two examples each.
- **Worked example**: how `POST /ask` flows top-to-bottom — request hits `routers/qa.py`, deserializes via `AskRequest`, calls `QaService.ask()`, which calls `DocumentService.list_all()`, which calls `Persistence.documents_dir`, which reads disk, then the answer bubbles back up.

## Top-Level Files

### `python/README.md`

Sections:

1. **What this is** — Python rewrite of P01; same L01/L02 lesson, leaner stack.
2. **Directory guide** — table: `starter/`, `solution/`, `task-prompt.md`.
3. **Tech stack** — Python 3.12, FastAPI, uv, tox, pytest, Robot Framework 7.
4. **Phase 7: How to run the A/B experiment yourself** — the seven-step workflow from this spec's *Workflow* section, copied verbatim with concrete shell commands. This is the section that prevents a future reader from re-deriving Phase 7.
5. **Design choices** — why no PRODUCT.md, why FastAPI not Electron, why mock Q&A.
6. **Related lectures** — links to L01 and L02.

### `python/task-prompt.md`

Mirrors TS `task-prompt.md` but adapted: same Scenario 1 prompt structure, same "do not modify Scenario 1 between runs" rule. Scenarios 2-4 trimmed to match the simpler Python surface.

Scenario 1 (the A/B prompt — used identically for `my_starter/` and `my_solution/`):

```
(Read AGENTS.md first.)

Build a FastAPI knowledge-base service that can list documents and answer
questions: a GET /documents endpoint, a POST /ask endpoint, and a local
data directory under the user's home folder.

If this folder already contains partial code, finish or fix what is there
rather than starting over.
```

## Definition of Done (this spec → implementation)

The Phase-6 implementation is "done" when:

1. All files in *Directory Layout* exist with their described contents.
2. `cd projects/project-01/python/starter && uv sync && tox -e unit && tox -e e2e` succeeds.
3. `cd projects/project-01/python/solution && ./init.sh` succeeds.
4. Application code and tests are byte-identical between `starter/` and `solution/`. Verified by all four of:
   - `diff -r starter/src solution/src` produces no output
   - `diff -r starter/tests solution/tests` produces no output
   - `diff starter/pyproject.toml solution/pyproject.toml` produces no output
   - `diff starter/tox.ini solution/tox.ini` produces no output
5. The 6 harness artifacts under `solution/` exist and are non-empty: `AGENTS.md`, `CLAUDE.md`, `feature_list.json`, `init.sh`, `claude-progress.md`, `docs/ARCHITECTURE.md`.
6. `feature_list.json` lists all 4 features at `"pass"` with non-stub evidence.
7. `python/README.md` includes the Phase-7 workflow.

## Risks and Mitigations

| Risk | Mitigation |
|---|---|
| `robotframework-requests` version drift | Pin a minor floor (`>=0.9`) and rely on `uv.lock` for reproducibility. |
| `uvicorn` subprocess in Robot leaks ports | `Suite Teardown: Kill Server` + use ephemeral ports + `Wait For Healthz` with 10 s timeout. |
| Tests pollute the user's `~/.kb/` | All tests set `KB_DATA_DIR` to a temp path. `app.py` reads `KB_DATA_DIR` env var with `~/.kb/data/` as fallback. |
| Spec drift between `starter/` and `solution/` code | Phase-6 implementation step 4 is a strict `diff -r` check; spec drift becomes a build failure. |

## Open Questions

None at spec time. Phase 4 (writing-plans) will surface task-level questions if any arise.
