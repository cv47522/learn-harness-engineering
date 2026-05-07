# AGENTS.md -- Project 01: Baseline vs Minimal Harness

A local Electron knowledge-base app: a window with a document list on
the left, a Q&A panel on the right, and a local data directory under
the user's data folder. This `my_solution/` workspace contains the
same code as `my_starter/` plus a harness -- the goal is to repair the
app the harness-less agent left buggy, not to rewrite it from scratch.

## Startup Workflow

Before writing any code:

1. Confirm the working directory with `pwd`.
2. Read this file completely.
3. Read `docs/ARCHITECTURE.md` for the four-layer Electron rules.
4. Read `codex-progress.md` for the latest verified state and next
   step.
5. Read `feature_list.json` and pick the highest-priority unfinished
   feature.
6. Review recent commits with `git log --oneline -5`.
7. Run `./init.sh` to verify the project still builds and tests pass.

If `./init.sh` fails on a step you did not introduce, fix that first.
Do not pile new feature work on top of broken baseline verification.

## Tech Stack

- Electron 33, TypeScript 5.7 strict mode (no implicit `any`).
- React 18 + Vite 6 in the renderer.
- Vitest for unit tests; this project has no end-to-end harness.
- All persistent state is plain JSON or text under
  `app.getPath('userData')/knowledge-base-data/`. No database.

## Working Rules

- Work on one feature at a time. Pull it from `feature_list.json`.
- A feature is not "done" until verification passes and evidence is
  recorded -- adding code is not enough.
- Stay inside the selected feature's scope. Avoid drive-by edits to
  unrelated files.
- Do not weaken or skip verification commands to make the build pass.
- Prefer durable repo artifacts (commits, JSON state) over chat
  summaries.

## Verification Commands

Run these before claiming any feature is done:

```bash
./init.sh           # full path: install + check + build
npm run check       # TypeScript type-check only
npm test            # Vitest run
npm run dev         # Launch Electron and observe the window
```

## Definition of Done

A feature is done only when ALL of the following are true:

- The target behavior is implemented in code.
- `npm run check` and `npm test` both pass.
- `npm run dev` launches the window with no console errors during
  the feature's flow.
- The feature in `feature_list.json` has `status: "passing"` with
  evidence (command run + observed output).
- The repo is restartable: a fresh clone running `./init.sh`
  succeeds.

## Required Artifacts

- `feature_list.json` -- source of truth for feature state.
- `codex-progress.md` -- session log and current verified status.
- `init.sh` -- standard startup and verification path.
- `docs/ARCHITECTURE.md` -- hard layer boundaries.

## End of Session

Before ending a session:

1. Update `codex-progress.md` with what ran, what passed, what is
   next.
2. Update `feature_list.json` for any feature whose status changed.
3. Record any unresolved blocker so the next session does not retry
   it blindly.
4. Commit with a descriptive message once the work is in a safe
   state.
5. Leave the repo clean enough for the next session to run
   `./init.sh` immediately.
