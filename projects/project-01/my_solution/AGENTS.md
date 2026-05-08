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

## Verification -- Automated (agent must run)

These are the only commands an agent is required to run before
handing a feature off:

```bash
./init.sh           # full path: install + check + build
npm run check       # TypeScript type-check only
npm test            # Vitest run
npm run dev:smoke   # bounded Electron boot check (deterministic exit)
```

Plus any feature-specific static audits called out in the
`automated_verification` array of `feature_list.json` (for example,
`rg` checks for forbidden imports or raw IPC channel literals).

`npm run dev:smoke` builds the app, launches Electron, holds the
process for a short window, then exits with code 0 if the main
process stayed up and no app-level errors landed in stderr. It is
agent-runnable: no human, no interactive UI. If the agent's runtime
denies process spawn or there is no display server at all, this
command will fail -- skip it and rely on the manual handoff below.

### What "no console errors" means

Chromium emits environmental warnings on Linux/WSL that are NOT
application errors and MUST be ignored when judging launch:

- GPU / `command_buffer_proxy_impl` / `ContextResult::kTransientFailure`
- `SwiftShader` / `MESA-LOADER` / `libva` / `vaapi`
- `chrome-sandbox` / `SUID sandbox` ownership warnings
- `Failed to connect to the bus` / dbus warnings

Only fail the gate on errors emitted from `src/` (preload bridge
failures, IPC handler exceptions, uncaught promise rejections, or
explicit `console.error` from app code). `dev:smoke` already filters
the noise list above.

## Verification -- Manual (human-only, GUI required)

`npm run dev` launches an interactive Electron window. Agents
running headless, under a sandboxed shell (Codex sub-agents, WSL
without `$DISPLAY`, CI), or otherwise unable to observe a window
MUST NOT attempt it. Instead:

1. Confirm every command in `automated_verification` is passing
   and recorded under `automated_evidence`.
2. Move the feature to `status: "awaiting_manual_verification"`.
3. Fill `manual_verification_steps` and leave `manual_evidence`
   empty for the human.
4. Stop. A human runs `npm run dev`, walks the steps, and either
   promotes the feature to `passing` with `manual_evidence`
   filled, or demotes it to `blocked` with the failure recorded.

## Definition of Done

A feature reaches `passing` only when ALL of the following are true:

- The target behavior is implemented in code.
- `npm run check`, `npm test`, and `npm run dev:smoke` all pass.
- `automated_evidence` lists the commands run and observed result.
- `manual_evidence` lists the human's `npm run dev` observations
  for each item in `manual_verification_steps`.
- The repo is restartable: a fresh clone running `./init.sh`
  succeeds.

If the agent finishes all automated work but cannot run the
manual checks, leaving the feature at
`awaiting_manual_verification` is a successful handoff, not a
failure.

## Required Artifacts

- `feature_list.json` -- source of truth for feature state.
- `codex-progress.md` -- session log and current verified status.
- `init.sh` -- standard startup and verification path.
- `docs/ARCHITECTURE.md` -- hard layer boundaries.

## End of Session

Before ending a session:

1. Update `codex-progress.md` with what ran, what passed, what is
   next, and any feature waiting on manual verification.
2. Update `feature_list.json` for any feature whose status changed,
   including moves into `awaiting_manual_verification`.
3. Record any unresolved blocker so the next session does not retry
   it blindly.
4. Commit with a descriptive message once the work is in a safe
   state.
5. Leave the repo clean enough for the next session to run
   `./init.sh` immediately.
