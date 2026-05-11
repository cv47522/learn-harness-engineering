# Project 01 (Python): Baseline vs Minimal Harness

A FastAPI rewrite of the Electron knowledge-base in `projects/project-01/typescript/`. Same L01/L02 lesson, leaner stack: no GUI, no IPC, no display-server quirks — just a four-layer Python service so the harness is the loudest thing in the repo.

## Directory Guide

| Directory        | Purpose                                                                                            |
|------------------|----------------------------------------------------------------------------------------------------|
| `starter/`       | **Reference baseline**: working FastAPI app with NO harness files. What "weak harness" looks like. |
| `solution/`      | **Reference with-harness**: same code + 6 harness files (AGENTS.md, CLAUDE.md, feature_list.json, init.sh, claude-progress.md, docs/ARCHITECTURE.md). |
| `task-prompt.md` | The scenario prompts used to drive the agent during the A/B experiment.                            |

`starter/` and `solution/` ship **byte-identical** application code and tests. Only `solution/` adds the harness artifacts. This preserves the L01/L02 invariant: the harness is the only changing variable.

## Tech Stack

- Python 3.12
- FastAPI + Pydantic v2 + uvicorn
- `uv` for dependency management
- `tox` (with `tox-uv`) for test orchestration: two envs, `unit` and `e2e`
- `pytest` for internal tests
- Robot Framework 7 + `robotframework-requests` for end-to-end HTTP tests

## Phase 7: How to Run the A/B Experiment Yourself

`starter/` and `solution/` are references. The L01/L02 lesson happens when YOU run the agent twice and compare. Do not skip this — it is the entire point of the project.

```bash
# Step A: empty workspace, weak harness — the agent builds from scratch.
cd projects/project-01/python
mkdir my_starter && cd my_starter

# Open Claude Code (or Codex) in this directory.
# Paste the contents of ../task-prompt.md "Scenario 1" VERBATIM.
# Let the agent run. Record which features fail. These are the bugs
# the harness is supposed to repair.

# Step B: seed my_solution/ with the SAME buggy code.
cd ..
cp -r my_starter/. my_solution/

# Step C: add the 6 harness files to my_solution/ ONLY.
cp solution/AGENTS.md            my_solution/
cp solution/CLAUDE.md            my_solution/
cp solution/feature_list.json    my_solution/
cp solution/init.sh              my_solution/
cp solution/claude-progress.md   my_solution/
cp -r solution/docs              my_solution/

# Step D: re-run the SAME Scenario 1 prompt inside my_solution/.
cd my_solution
# Open Claude Code (or Codex) again in this directory.
# Paste the SAME prompt from Step A. The prompt is byte-identical.
# Only the harness changed.

# Step E: compare.
# - Did the harness-equipped run repair the bugs from Step A?
# - How many retries before `uv run tox -e e2e` produced 7/7 passed?
# - Did the agent claim "done" before the verification commands passed?
```

The crucial invariant: **the prompt is byte-identical between Step A and Step D. Only the harness changes.** If you change the prompt, you're testing two variables at once and the comparison stops being meaningful. See `task-prompt.md` for the prompt and the rule that pins it.

## Design Choices

### Why FastAPI instead of Electron?

The Electron version in `projects/project-01/typescript/` is faithful to L01/L02 but the GUI stack (Electron + Vite + React + IPC + WSL2 GPU quirks) makes the codebase noisy to debug. The harness lesson gets buried under scaffolding. The FastAPI version drops the GUI surface so the harness is the loudest thing in the repo.

### Why no `docs/PRODUCT.md`?

The four features in this project are simple enough that the `description` and `verification` fields in `feature_list.json` are themselves the spec. Adding a `PRODUCT.md` would only restate them. (Same argument as the TypeScript project's `my_solution/`.)

### Why mock Q&A?

The lesson is harness reliability, not Q&A quality. A deterministic mock answer with deterministic citations keeps the project offline-runnable and the e2e contract stable. Real LLM Q&A arrives in later projects.

## Related Lectures

- [Lecture 01: Why Capable Agents Still Fail](../../../docs/en/lectures/lecture-01-why-capable-agents-still-fail/index.md)
- [Lecture 02: What a Harness Actually Is](../../../docs/en/lectures/lecture-02-what-a-harness-actually-is/index.md)

## Related Projects

- [Project 01 (TypeScript)](../typescript/) — the original Electron version this is a rewrite of.
