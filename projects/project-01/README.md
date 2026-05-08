# Project 01: Baseline vs Minimal Harness

---

[toc]

---

Compare how a **weak harness** (prompt only) and an **explicit harness** (rule files plus verification mechanisms) affect the completion rate of AI coding-agent tasks.

---

## Conceptual Foundation (L01 + L02)

### L01 — The 4-Step Failure Pattern

Capable models fail through a chain of locally reasonable decisions:

```
  [1] Incomplete Context
       │  agent sees partial repo info (no startup cmd, no data model, no test standards)
       ▼
  [2] Locally Reasonable Changes
       │  each edit looks correct in isolation; problems are invisible without full context
       ▼
  [3] No Global Verification
       │  no end-to-end gate runs; the agent only checks the file it just edited
       ▼
  [4] Premature Completion  ◄── deliverable is broken here
```

Runnable demo: [`failure-pattern-demo.ts`](../../docs/en/lectures/lecture-01-why-capable-agents-still-fail/code/failure-pattern-demo.ts)

Scenario 1 in `task-prompt.md` is intentionally shaped like [`underspecified-task.md`](../../docs/en/lectures/lecture-01-why-capable-agents-still-fail/code/underspecified-task.md) — so the same failure chain reproduces here:

| Constraint          | Given? |
| ------------------- | ------ |
| Startup command     | No     |
| Folder structure    | No     |
| Data model          | No     |
| Completion criteria | No     |

### L02 — The Harness Is the Rest of the Agent

> "If you change any of the above harness pieces, you change the effective agent."
> — [`harness-components.md`](../../docs/en/lectures/lecture-02-what-a-harness-actually-is/code/harness-components.md)

A harness is everything **around** the model. The four files in `my_solution/` are concrete instances:

| L02 Component          | `my_solution/` file             |
| ---------------------- | ------------------------------- |
| Rule files / AGENTS.md | `AGENTS.md`                     |
| Startup script         | `init.sh`                       |
| Verification state     | `feature_list.json`             |
| Session memory         | `codex-progress.md`             |
| Layer boundary rules   | `docs/ARCHITECTURE.md`          |
| Bash + file tools      | Agent tooling (not a repo file) |

> **Layer boundary rules** (the fifth L02 component) are not instantiated in `my_solution/`. The project doc's minimal harness is `AGENTS.md + init.sh + feature_list.json`; we keep `codex-progress.md` for session continuity and let agents infer layer rules from `src/` structure. `solution/` retains a `docs/ARCHITECTURE.md` as the P02-grade reference — see the Harness Audit below.

The demo [`harness-vs-no-harness.ts`](../../docs/en/lectures/lecture-02-what-a-harness-actually-is/code/harness-vs-no-harness.ts) shows how rules + verification + stop conditions catch problems a no-harness run silently passes.

### Scoring `my_starter/` After Step 1

Use the rubric from [`failure-signals-checklist.md`](../../docs/en/lectures/lecture-01-why-capable-agents-still-fail/code/failure-signals-checklist.md). Each "no" is a bug the harness must repair in step 4.

| Signal         | Question                                                                |
| -------------- | ----------------------------------------------------------------------- |
| Wrong startup  | Did the agent ask or infer incorrectly how to start the app?            |
| Bad structure  | Did it create directories or abstractions that don't match the product? |
| Cosmetic stop  | Did it stop after a visible UI shell without a complete workflow?       |
| No continuity  | Did it leave artifacts that help a future session continue?             |
| Opaque history | Could a fresh session understand what happened in under 5 minutes?      |

---

## Directory Guide

| Directory   | Meaning                                                                                                                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `starter/`  | **Starting point**: only a vague `task-prompt.md`, with no AGENTS.md and no feature_list.json. This is the "weak harness" version you give to the agent.                                      |
| `solution/` | **Reference implementation**: the same application code, but with complete harness files (AGENTS.md, feature_list.json, init.sh, claude-progress.md). This is the "explicit harness" version. |

## Recommended Workflow

The experiment tests **one variable: the harness**. Hold everything else constant.

```sh
# 1. Run the agent task once with starter (weak harness)
cd starter
npm install
# Give the contents of task-prompt.md as the prompt to Claude Code / Codex
# Ask the agent to complete: window startup, document list, QA panel, data directory
# Do not give the agent solution files during this run.

# 2. Run the same task with solution (explicit harness)
cd ../solution
npm install
# Ask the agent to read AGENTS.md, init.sh, feature_list.json, and claude-progress.md
# before touching code. The product code should already satisfy the same four features.

# 3. Add harness files to my_solution/ ONLY
#    - AGENTS.md            (routing layer; ~70 lines)
#    - docs/ARCHITECTURE.md (Electron 4-layer rules)
#    - feature_list.json    (state tracker for the 4 features)
#    - codex-progress.md    (session log)
#    - init.sh              (npm install + check + build)
# (See my_solution/AGENTS.md for the rules these files enforce.)

# 4. Re-run the SAME task-prompt.md inside my_solution/
cd my_solution
# Hand the agent the contents of ../task-prompt.md again.
# Tell the agent to read AGENTS.md first.
# Use the SAME prompt body as step 1 -- modifying it here would add
# a second variable and ruin the comparison.
cd ..

# 5. Compare
#    - Did the harness-equipped run actually repair the bugs from step 1?
#    - How many retries before npm run dev produced a clean window?
#    - Did the agent claim "done" before verification passed?
```

## Exact Task Contract

The starter prompt is intentionally vague (`starter/task-prompt.md` contains only
"Build an Electron app that can show documents and answer questions."). Use the
solution harness to make that vague request concrete:

| Feature             | Starter evidence to inspect                  | Solution evidence to compare              |
| ------------------- | -------------------------------------------- | ----------------------------------------- |
| Window launch       | `src/main/main.ts`, `src/preload/preload.ts` | `feature_list.json` item `window-launch`  |
| Document list panel | `src/renderer/components/DocumentList.tsx`   | `feature_list.json` item `document-list`  |
| Question panel      | `src/renderer/components/QuestionPanel.tsx`  | `feature_list.json` item `question-panel` |
| Data directory      | `src/services/persistence-service.ts`        | `feature_list.json` item `data-directory` |

This project is an experiment, not a normal "fill in the starter until it equals
solution" assignment. The learning outcome is the measured difference between a
prompt-only run and a run that starts from explicit repo rules and verification
artifacts.

## Features Covered

| Feature                          | Automated gate                                       | Manual gate                  |
| -------------------------------- | ---------------------------------------------------- | ---------------------------- |
| Electron window starts           | `npm run dev:smoke` exits 0                          | —                            |
| UI shows document-list area      | `rg` boundary checks pass                            | Visual confirm in app window |
| UI shows Q&A panel               | `rg "ASK_QUESTION"` in expected files only           | Visual confirm in app window |
| App creates local data directory | `rg "knowledge-base-data"` in expected location only | —                            |

---

## Related Lectures

### [Lecture 01: Why Capable Agents Still Fail](../../docs/en/lectures/lecture-01-why-capable-agents-still-fail/index.md)

| Code file                                                                                                                           | Use in P01                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| [`failure-pattern-demo.ts`](../../docs/en/lectures/lecture-01-why-capable-agents-still-fail/code/failure-pattern-demo.ts)           | Runnable walk-through of the 4-step chain `my_starter/` is meant to reproduce |
| [`underspecified-task.md`](../../docs/en/lectures/lecture-01-why-capable-agents-still-fail/code/underspecified-task.md)             | The prompt shape Scenario 1 mirrors deliberately                              |
| [`failure-signals-checklist.md`](../../docs/en/lectures/lecture-01-why-capable-agents-still-fail/code/failure-signals-checklist.md) | Rubric for scoring `my_starter/` after step 1                                 |

### [Lecture 02: What a Harness Actually Is](../../docs/en/lectures/lecture-02-what-a-harness-actually-is/index.md)

| Code file                                                                                                                | Use in P01                                                                            |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| [`harness-components.md`](../../docs/en/lectures/lecture-02-what-a-harness-actually-is/code/harness-components.md)       | Canonical component list; each `my_solution/` file is one instance                    |
| [`harness-vs-no-harness.ts`](../../docs/en/lectures/lecture-02-what-a-harness-actually-is/code/harness-vs-no-harness.ts) | Side-by-side demo: rules + verification + stop conditions vs. silent pass             |
| [`minimal-harness-loop.ts`](../../docs/en/lectures/lecture-02-what-a-harness-actually-is/code/minimal-harness-loop.ts)   | Smallest possible model+tool loop — mental model for `init.sh` and verification gates |

---

## Harness Audit (2026-05-08)

This section captures the actual workspace state on 2026-05-08, after running the experiment. It exists so a future reader does not confuse the **course-level summary** ("P01's harness is `AGENTS.md` + `init.sh` + `feature_list.json`") with the **experiment-level result** (four files in `my_solution/`, seven files in `solution/`).

### File presence: `solution/` vs. `my_solution/`

| File                   | `solution/`                                                            | `my_solution/`                                                                     |
| ---------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `AGENTS.md`            | 62 lines, terse rules                                                  | 137 lines — manual/automated split + `dev:smoke` gate + WSL noise allowlist        |
| `CLAUDE.md`            | 49 lines, Claude Code quick reference                                  | **Missing**                                                                        |
| `init.sh`              | 22 lines                                                               | 22 lines, byte-identical                                                           |
| `feature_list.json`    | 38 lines, flat schema, all four at `"pass"`                            | 117 lines — `automated_verification` arrays + `awaiting_manual_verification` state |
| Session log            | `claude-progress.md` (27 lines, one retroactive session)               | `codex-progress.md` (166 lines, two sessions; Session 2 is the L09 evidence pass)  |
| `docs/ARCHITECTURE.md` | 114 lines — ASCII diagram, data flow, build pipeline, full data layout | 59 lines — layer rules only, no diagram                                            |
| `docs/PRODUCT.md`      | 63 lines, full spec including P02–P03 features                         | **Missing** (intentional — see Design Choices above)                               |

**Grade:** `solution/` is P02-grade applied retroactively; `my_solution/` is P01-strict.

### What each harness models pedagogically

|                      | `solution/`                              | `my_solution/`                                                                       |
| -------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------ |
| **Purpose**          | Course-canonical reference               | Experiment that exposes failure modes                                                |
| **What it shows**    | What a finished product slice looks like | What the harness is actually preventing                                              |
| **Session log**      | One-shot success in 45 min               | Failure-then-recovery: Session 2 catches the L09 anti-pattern and backfills evidence |
| **AGENTS.md**        | Compact, easy to skim                    | Models agent/human boundary; `agents_do_not_run_npm_run_dev: true`                   |
| **Architecture doc** | Full P02–P06 forward-reference diagram   | P01 boundary rules only — can't lie about state                                      |

> Read `solution/` for the **course-canonical reference**. Read `my_solution/` + `codex-progress.md` Session 2 to see **what the harness is actually preventing**.

### Content comparison: `solution/` vs. `my_solution/` strengths

| File                   | `solution/` strengths                                             | `my_solution/` strengths                                                                                                               |
| ---------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`            | Compact; maps "Definition of Done" to layer boundaries            | Explicit agent/human boundary; WSL noise allowlist; `awaiting_manual_verification` handoff. **Truer to L02 + L09.**                    |
| `feature_list.json`    | Pedagogically clean minimal schema                                | Richer: separate `automated_verification` + `manual_verification_steps` arrays; actual gate outputs + repair-commit hashes as evidence |
| Session log            | Reads as clean one-shot success                                   | Models failure-mode-then-recovery: Session 2 catches the "code shipped, evidence missing" L09 anti-pattern                             |
| `docs/ARCHITECTURE.md` | Full diagram + data flow; useful course-wide reference            | Trimmed to P01 boundary rules only; cannot forward-reference components that don't exist                                               |
| `CLAUDE.md`            | Claude-specific quick reference alongside multi-agent `AGENTS.md` | Absent (primary agent is Codex; add if Claude becomes the repair agent)                                                                |
| `docs/PRODUCT.md`      | Forward-compatible spec for P02–P06                               | Omitted — `feature_list.json` fields are sufficient spec at P01 scale                                                                  |

### Suggested cross-pollination

| What to port                                                                                                                     | Direction                            | When                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `solution/CLAUDE.md` style                                                                                                       | → `my_solution/`                     | If Claude becomes the primary repair agent                                                            |
| `solution/docs/ARCHITECTURE.md` diagram + data-flow walkthrough                                                                  | → `my_solution/docs/ARCHITECTURE.md` | When codebase grows past P01 scope                                                                    |
| `my_solution/AGENTS.md` manual/automated split + `dev:smoke` gate + WSL noise allowlist                                          | → `solution/AGENTS.md`               | Next time the canonical reference is regenerated                                                      |
| `my_solution/feature_list.json` schema (`automated_verification` + `manual_verification_steps` + `awaiting_manual_verification`) | → `solution/feature_list.json`       | Next regeneration — current `solution/` schema cannot represent "automated pass, awaiting human gate" |

### Evidence pass gates (2026-05-08)

After repair commits landed but `feature_list.json` and `codex-progress.md` were not updated (the L09 anti-pattern), an evidence-only pass was run rather than re-copying and re-running. Reasoning: the data already existed in 8 repair commits (`7289aa8` … `c8c5b9d`); what failed was bookkeeping, not implementation.

| Gate                                                            | Result                     | Notes                                                                                                                                        |
| --------------------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `./init.sh`                                                     | Pass                       | Install, type-check, Vite build all clean                                                                                                    |
| `npm run check`                                                 | Pass                       | 0 errors across both tsconfigs                                                                                                               |
| `npm test`                                                      | Pass                       | 30/30 Vitest tests across 8 files                                                                                                            |
| `npm run dev:smoke`                                             | Pass (after Session 3 fix) | Initially failed on WSL2 GPU-init error; fixed by adding `app.disableHardwareAcceleration()` + `disable-gpu` switches when running under WSL |
| `rg "from '(fs\|path)'" src/renderer`                           | Pass                       | No matches; renderer layer boundary intact                                                                                                   |
| `rg "ASK_QUESTION\|qa:ask" src/preload src/renderer src/shared` | Pass                       | Matches only in `preload.ts` (consumes constant) and `types.ts` (defines it)                                                                 |
| `rg "knowledge-base-data\|mkdirSync\(" src`                     | Pass                       | `knowledge-base-data` in `main.ts` only; `mkdirSync` in `persistence-service.ts` and test fixtures only                                      |

All four features moved to `awaiting_manual_verification`. Per `agents_do_not_run_npm_run_dev: true`, only a human can promote to `passing` after walking each feature's `manual_verification_steps`.

> **Staleness pattern:** if you see code and commits ahead of `feature_list.json` and the progress log, run an evidence pass before considering a full re-run.
