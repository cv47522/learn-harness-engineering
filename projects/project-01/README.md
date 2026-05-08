# Project 01: Baseline vs Minimal Harness

---

[toc]

---

Compare how a weak harness (prompt only) and an explicit harness (rule files plus verification mechanisms) affect the completion rate of AI coding-agent tasks.

## Directory Guide

| Directory   | Meaning                                                                                                                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `starter/`  | **Starting point**: only a vague `task-prompt.md`, with no AGENTS.md and no feature_list.json. This is the "weak harness" version you give to the agent.                                      |
| `solution/` | **Reference implementation**: the same application code, but with complete harness files (AGENTS.md, feature_list.json, init.sh, claude-progress.md). This is the "explicit harness" version. |

## Recommended Workflow

The point of this project is to isolate the value of the harness. To do that cleanly, change one thing at a time.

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

- Electron window starts successfully
- User Interface (UI) shows the document-list area
- UI shows the Q&A panel
- App creates and uses a local data directory

## Related Lectures

- [Lecture 01: Why Capable Agents Still Fail](../../docs/en/lectures/lecture-01-why-capable-agents-still-fail/index.md)
- [Lecture 02: What a Harness Actually Is](../../docs/en/lectures/lecture-02-what-a-harness-actually-is/index.md)

---

## Harness Audit (2026-05-08)

This section captures the actual state of the four workspaces in this repo on 2026-05-08, after running the experiment described above. It exists so a future agent or reader does not confuse the **course-level summary** ("P01's harness is `AGENTS.md` + `init.sh` + `feature_list.json`", per `docs/en/projects/project-01-baseline-vs-minimal-harness/index.md`) with the **experiment-level requirement** for P01 (the 5 files this README enumerates).

### File presence: `solution/` vs. `my_solution/`

The course `solution/` was populated on 2026-05-08 from the upstream harness reference. It and `my_solution/` now both ship harness files, but they target different audiences and have noticeably different content shapes.

| File                   | `solution/`                                                                                  | `my_solution/`                                                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`            | Present (62 lines, terse rules)                                                              | Present (137 lines, with manual-vs-automated split + `dev:smoke` gate + WSL noise allowlist)                                          |
| `CLAUDE.md`            | Present (49 lines, Claude Code quick reference)                                              | Missing                                                                                                                               |
| `init.sh`              | Present (22 lines)                                                                           | Present (22 lines, byte-identical)                                                                                                    |
| `feature_list.json`    | Present (38 lines, flat schema, all four at `"pass"`)                                        | Present (117 lines: rules block + status legend + per-feature `automated_verification` arrays + `awaiting_manual_verification` state) |
| Session log            | Present as `claude-progress.md` (27 lines, one retroactive session)                          | Present as `codex-progress.md` (166 lines, two sessions; Session 2 is the L09 evidence pass)                                          |
| `docs/ARCHITECTURE.md` | Present (114 lines: ASCII layer diagram, data flow, build pipeline, full data layout)        | Present (59 lines: layer rules only, no diagram)                                                                                      |
| `docs/PRODUCT.md`      | Present (63 lines, full product spec including P02–P03 features like indexing and citations) | Missing (omitted intentionally per this README's "Design Choices" section)                                                            |

### Reconciling with `projects/README.md`

The repo-level focus map at `learn-harness-engineering/projects/README.md` previously summarized P01's harness as three files (`AGENTS.md` + `init.sh` + `feature_list.json`), matching the lecture-level course text. That row now reflects what is actually on disk: the course `solution/` ships seven harness files (P02-grade), `my_solution/` ships five (the P01 minimum this README requires).

### Content comparison: which file is "better" for which purpose

These artifacts were optimized for different audiences. Neither is strictly "better" -- they trade off illustrative clarity against operational rigor.

| File                   | `solution/` strengths                                                                                                                                                                                                               | `my_solution/` strengths                                                                                                                                                                                                                                                                                                                                            |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`            | Compact and easy to skim; directly maps a "Definition of Done" to layer boundaries; references `PRODUCT.md`.                                                                                                                        | Models the agent/human boundary explicitly: a `Verification -- Automated (agent must run)` block and a separate `Verification -- Manual (human-only, GUI required)` block, plus `agents_do_not_run_npm_run_dev: true`. Documents the WSL/Chromium stderr noise allowlist and the `awaiting_manual_verification` handoff. **Truer to L02 + L09 than the reference.** |
| `feature_list.json`    | Minimal schema (`status` / `evidence` / `testedAt`) is pedagogically clean.                                                                                                                                                         | Richer schema: `automated_verification` and `manual_verification_steps` are separate arrays per feature; static-audit `rg` commands are inlined; the `awaiting_manual_verification` state encodes the human gate. Carries actual command outputs and repair-commit hashes as evidence.                                                                              |
| Session log            | Concise; reads as a clean one-shot success.                                                                                                                                                                                         | Models the **failure-mode-then-recovery** path that the harness is supposed to prevent: Session 1 sets up the harness, Session 2 (the evidence pass) catches the L09 anti-pattern (code shipped, evidence missing) and backfills it without rerunning the experiment.                                                                                               |
| `docs/ARCHITECTURE.md` | Richer reference: layer diagram, data-flow walkthrough, build pipeline, complete data layout. Forward-references P02–P06 components (DocumentDetail, ImportPanel, IndexingService, etc.). Useful as a course-wide architecture map. | Trimmed to just the boundary rules (`fs`/`path` forbidden in renderer, IPC names live in `IPC_CHANNELS`, async-only). Names only files that exist in the P01 codebase, so it can't lie about state.                                                                                                                                                                 |
| `CLAUDE.md`            | Provides a Claude-specific quick reference next to the multi-agent `AGENTS.md`, which is good practice when a primary agent has its own conventions.                                                                                | Absent. Does not matter when the primary agent is Codex; would be appropriate to add if Claude becomes the primary repair agent.                                                                                                                                                                                                                                    |
| `docs/PRODUCT.md`      | Useful as a forward-compatible product spec for P02–P06.                                                                                                                                                                            | Omitted, per this README's own argument: "For P01 specifically, the four features are simple enough that the `description` and `verification` fields in `feature_list.json` are their own spec -- adding `docs/PRODUCT.md` would only restate them."                                                                                                                |

### Reading the deltas pedagogically

The two harnesses model different lessons.

- **`solution/` is a P02-grade scaffold applied retroactively to P01.** It already carries `PRODUCT.md`, `CLAUDE.md`, and an architecture doc that names P02–P03 components. The session log records a one-shot success in 45 minutes. This is what the _finished_ product slice looks like; it does not show the failure modes that justify the harness.
- **`my_solution/` is a P01-strict harness that exposes the L02 + L09 failure modes.** It enforces the agent/human boundary, models a real "agent declared done before recording evidence" recovery, and only encodes architecture rules that apply to P01's actual code. It is harder to skim but truer to the lecture material.

If a future reader wants the **course-canonical reference**, read `solution/`. If they want to see **what the harness is actually preventing**, read `my_solution/` plus its Session 2 entry in `codex-progress.md`.

### Suggested cross-pollination

A few items in `solution/` are worth porting to `my_solution/`, and vice versa:

- **Port `solution/CLAUDE.md` style → `my_solution/`** if Claude becomes the primary repair agent. Right now the primary repair agent is Codex, so `codex-progress.md` is the correct file. If both agents end up touching the workspace, follow the multi-agent doc convention: keep `AGENTS.md` as the shared truth and add a thin `CLAUDE.md` (and/or update `codex-progress.md`) per agent.
- **Port `solution/docs/ARCHITECTURE.md`'s diagram and data-flow walkthrough → `my_solution/docs/ARCHITECTURE.md`** when the codebase grows past P01 scope. Keep the strict layer rules `my_solution/` already has.
- **Port `my_solution/AGENTS.md`'s manual-vs-automated split + `dev:smoke` gate + WSL noise allowlist → `solution/AGENTS.md`** for the next time the canonical reference is regenerated. This is the single biggest gap in the upstream reference today: it allows an agent to claim "Definition of Done" by running `npm run dev`, which the agent rule `agents_do_not_run_npm_run_dev: true` explicitly forbids in `my_solution/`.
- **Port `my_solution/feature_list.json`'s schema (`automated_verification` + `manual_verification_steps` + `awaiting_manual_verification` state) → `solution/feature_list.json`** when the upstream is regenerated. The current `solution/` schema cannot represent "automated checks pass, awaiting human gate", which is the L09-correct state.

### `my_solution/` evidence pass on 2026-05-08

After the agent that executed `my_solution/docs/superpowers/plans/2026-05-08-all-features-repair.md` landed real fixes for all four features but did **not** update `feature_list.json` or `codex-progress.md` to reflect them, an evidence-only pass was run instead of re-copying `my_starter/` and re-running `task-prompt.md`. The reasoning is in `codex-progress.md` Session 2; the short version is below.

Gate results from running every command in `AGENTS.md` plus each feature's `automated_verification`:

| Gate                                                            | Result                     | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `./init.sh`                                                     | Pass                       | Install, type-check, and Vite production build all clean.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `npm run check`                                                 | Pass                       | 0 errors across `tsconfig.node.json` and `tsconfig.json`.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `npm test`                                                      | Pass                       | 30 of 30 Vitest tests passed across 8 files.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `npm run dev:smoke`                                             | Pass (after Session 3 fix) | Initially failed on `viz_main_impl.cc(181) Exiting GPU process due to errors during initialization` -- a Chromium GPU-init error on WSL2 without a display server. Resolved in Session 3 by adding a WSL guard to `src/main/main.ts` that calls `app.disableHardwareAcceleration()` and appends the `disable-gpu` / `disable-software-rasterizer` switches when running under WSL. The smoke script now reports "Electron held alive for the smoke window with no app-level errors" and exits 0. |
| `rg "from '(fs\|path)'" src/renderer`                           | Pass                       | No matches; renderer layer boundary intact.                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `rg "ASK_QUESTION\|qa:ask" src/preload src/renderer src/shared` | Pass                       | Matches only in `src/preload/preload.ts` (consumes `IPC_CHANNELS.ASK_QUESTION`) and `src/shared/types.ts` (the constant). No raw channel literal in `src/renderer`.                                                                                                                                                                                                                                                                                                                              |
| `rg "knowledge-base-data\|mkdirSync\(" src`                     | Pass                       | The literal `knowledge-base-data` appears only in `src/main/main.ts` where it is passed to `PersistenceService`; `mkdirSync` is confined to `src/services/persistence-service.ts` and to test fixtures.                                                                                                                                                                                                                                                                                          |

All four features moved from `not_started` to `awaiting_manual_verification` in `feature_list.json` with the gate outputs and the relevant repair-commit hashes recorded under `automated_evidence`. Per the project rule `agents_do_not_run_npm_run_dev: true`, only a human can promote a feature to `passing` after walking each feature's `manual_verification_steps`.

Session 3 (later the same day) closed the WSL `dev:smoke` gap by adding the WSL guard described in the gate-results table above and recorded the smoke pass under `window-launch.automated_evidence`. The handoff state is unchanged otherwise -- all four features remain at `awaiting_manual_verification`.

### Why an evidence pass instead of a fresh re-run

A fresh `cp -r my_starter/. my_solution/` followed by re-running `task-prompt.md` was rejected for two reasons:

- **The experimental result already exists.** Eight repair commits on this branch (`7289aa8`, `0f1fccb`, `218c9d3`, `d164b79`, `b0258ea`, `23b5509`, `75767f2`, `c8c5b9d`) are the data the experiment was meant to produce. Wiping `my_solution/` discards that data to test the harness again.
- **What failed was bookkeeping, not implementation.** The agent wrote code and tests but did not record evidence in `feature_list.json` or `codex-progress.md`. That is exactly the L09 pattern ("declaring victory early") the harness is supposed to catch. The fix is to do the bookkeeping the harness asks for, not to repeat the run.

If a future P01 reader sees the same staleness pattern -- code and commits ahead of `feature_list.json` and the progress log -- they should run the same evidence pass before considering a re-run.
