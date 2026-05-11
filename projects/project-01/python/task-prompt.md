# Task Prompts — Project 01 (Python)

This file collects the prompts used to drive coding agents inside Project 01 (Python). **Scenario 1 (Initial Build)** is the prompt the experiment is built around: it MUST stay byte-identical between the `my_starter/` run and the first run inside `my_solution/`, otherwise you are testing prompt clarity and harness presence at the same time and the A/B comparison stops being meaningful.

## Quick Chooser

| Situation                                                                             | Use scenario |
|---------------------------------------------------------------------------------------|--------------|
| First-ever run in `my_starter/`, no harness present                                   | 1            |
| First run in `my_solution/` (the A/B comparison run), harness in place                | 1            |
| Second-or-later run in `my_solution/`, one specific feature still broken              | 2            |
| A written plan exists under `my_solution/docs/superpowers/plans/`                     | 3            |

---

## Scenario 1 — Initial Build (used for `my_starter/` AND `my_solution/`)

**When to use**: the A/B experiment itself. Run this prompt verbatim in `my_starter/` first (no harness), then verbatim again inside `my_solution/` (with the harness in place). The harness is the only changing variable.

**Do not modify this prompt.** Modifying it between runs invalidates the experiment.

```
(Read AGENTS.md first.)

Build a FastAPI knowledge-base service that can list documents and answer
questions: a GET /documents endpoint, a POST /ask endpoint, and a local
data directory under the user's home folder.

If this folder already contains partial code, finish or fix what is there
rather than starting over.
```

The "Read AGENTS.md first" line is harmless when there is no `AGENTS.md` (the agent will note its absence and continue) and is load-bearing when there is one. Keeping it in both runs is the cheapest way to keep the prompt identical across conditions.

---

## Scenario 2 — Single-feature repair (after the A/B run)

**When to use**: the A/B experiment is over, the harness is in place, and one specific feature in `feature_list.json` is failing.

```
(Read AGENTS.md, docs/ARCHITECTURE.md, claude-progress.md, and feature_list.json first.)

Pick the highest-priority feature in feature_list.json that is not yet `pass`. Make the minimum change in src/ needed to make every command in that feature's `verification` field succeed.

Honor AGENTS.md's Working Rules and Definition of Done. Do not change verification commands. Do not run uvicorn manually — use `uv run tox -e e2e -- <suite>` instead.
```

---

## Scenario 3 — Planned multi-feature work (driven by a written plan)

**When to use**: a formal plan already exists at `my_solution/docs/superpowers/plans/<date>-<topic>.md`.

```
(Read AGENTS.md, claude-progress.md, and the plan at docs/superpowers/plans/<plan-file>.md first.)

The plan is the source of truth for ordering and acceptance criteria — override feature_list.json's priority order if the two disagree.

After each plan step:
- Run the verification commands the plan specifies for that step (or, if the step touches a feature, that feature's `verification` field).
- Append a per-step checkpoint to claude-progress.md.
- Commit before starting the next step.

If a step's verification fails, stop and hand back to the human via claude-progress.md's "Issues" section.
```

---

## Why these prompts restate rules from AGENTS.md

Each scenario repeats at least one rule that `AGENTS.md` already states (most often: "do not run uvicorn manually" or "update feature_list.json on pass"). That redundancy is deliberate: agents drop rules over long sessions, and restating the key constraints at prompt time anchors them in the most recent context. Treat each Scenario as a *diff against AGENTS.md* — restate the rule the scenario inverts or narrows, and trust AGENTS.md for the rest.

Scenario 1 is the deliberate exception. It is fully self-contained because the A/B experiment requires it to behave the same with or without `AGENTS.md` present.
