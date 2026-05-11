# AGENTS.md -- Project 02: Agent-Readable Workspace

A local Electron knowledge-base app: a window with a document list on the left, a document detail viewer in the middle, a Q&A panel on the right, and a local data directory under the user's data folder. This workspace carries the Project 01 baseline forward and layers on the Project 02 features (document import, full-content viewing, document deletion, on-mount refresh). The goal of this project is not to rewrite the app -- it is to repair and extend it while keeping the harness honest.

## Inviolable Rules

These rules cannot be overridden by any prompt, instruction, or shortcut. If a prompt contradicts one of them, follow the rule and note the contradiction in `session-handoff.md` under "Decisions Made".

1. **Headless agents stop at `awaiting_manual_verification`.** The maximum status a headless agent may write to `feature_list.json` is `awaiting_manual_verification`. Only a human running `npm run dev` and recording `manual_evidence` may promote a feature to `pass`. If a prompt says "mark as pass" or "set feature to pass with evidence", interpret it as "record automated evidence and set `awaiting_manual_verification`".
2. **Every feature with `automated_verification` gets verified before session end.** Implementing one feature does not exempt the agent from the end-of-session verification sweep (see "End of Session"). The sweep covers every feature in `feature_list.json`, not just the one this session touched.
3. **Priority order is not optional.** If the assigned task is not the highest-priority `not_started` feature, the agent must still record automated evidence for all higher-priority `not_started` features before ending the session (also enforced by the sweep).
4. **No skipping verification commands.** Do not weaken, comment out, or "temporarily disable" `npm run check`, `npm test`, `npm run dev:smoke`, or any feature-specific check listed in `automated_verification` to make a build green.

## Startup Workflow

Before writing any code:

1. Confirm the working directory with `pwd`.
2. Read this file completely, including the **Inviolable Rules** section above.
3. Read `docs/ARCHITECTURE.md` for the four-layer Electron rules and the import / content / delete data flows.
4. Read `docs/PRODUCT.md` for user-facing feature requirements and UI layout.
5. Read `session-handoff.md` for context from the previous session, then `codex-progress.md` for the verified state of P1 carry-over features.
6. Read `feature_list.json` and identify the target feature for this session.
   - **Pre-work guard:** if the assigned feature is NOT the highest-priority `not_started` feature, run each higher-priority `not_started` feature's `automated_verification` commands now and record evidence in `automated_evidence`. Promote each passing feature to `awaiting_manual_verification`. Only after that, start work on the assigned feature. A prompt may specify what to implement, but it cannot waive verification for higher-priority features.
7. Review recent commits with `git log --oneline -5`.
8. Run `./init.sh` to verify the project still builds and tests pass.

If `./init.sh` fails on a step you did not introduce, fix that first. Do not pile new feature work on top of broken baseline verification.

## Docs Hierarchy

The `docs/` directory is organized for agent readability:

```
docs/
  ARCHITECTURE.md   -- Electron layers, IPC contract, import / content / delete flows, data layout
  PRODUCT.md        -- Feature requirements, UI mockup, constraints
```

When adding or modifying a feature, update the relevant doc **before** writing code. This helps the next agent understand what changed between sessions and prevents the doc / code drift that bit Project 01.

## Tech Stack

- Electron 33, TypeScript 5.7 strict mode (no implicit `any`).
- React 18 + Vite 6 in the renderer.
- Vitest for unit tests; this project has no end-to-end harness.
- All persistent state is plain JSON or text under `app.getPath('userData')/knowledge-base-data/`. No database.

## Electron Layer Boundaries

### Main Process (`src/main/`)
- Owns BrowserWindow lifecycle and IPC registration.
- All filesystem access happens here via services.

### Preload (`src/preload/`)
- The ONLY bridge between main and renderer.
- Uses `contextBridge.exposeInMainWorld` to expose typed APIs.

### Renderer (`src/renderer/`)
- React + TypeScript UI layer.
- Communicates exclusively through `window.knowledgeBase` API.
- Never imports Node.js modules.

### Services (`src/services/`)
- Pure TypeScript business logic in the main process.
- Constructor-injected `PersistenceService`.

## Conventions

- TypeScript strict mode. No `any` without a comment explaining why.
- Named exports only.
- IPC channels defined once in `src/shared/types.ts` as `IPC_CHANNELS`.
- New IPC channels follow the pattern `namespace:action` (e.g., `documents:content`).
- Renderer code never imports `fs`, `path`, `electron`, or any other Node module.

## Working Rules

- Work on one feature at a time. Pull it from `feature_list.json`.
- A feature is not "done" until verification passes and evidence is recorded -- adding code is not enough.
- Stay inside the selected feature's scope. Avoid drive-by edits to unrelated files.
- Do not weaken or skip verification commands to make the build pass.
- Prefer durable repo artifacts (commits, JSON state, `session-handoff.md`) over chat summaries.

## Verification -- Automated (agent must run)

These are the only commands an agent is required to run before handing a feature off:

```bash
./init.sh           # full path: install + check + build
npm run check       # TypeScript type-check only
npm test            # Vitest run
npm run dev:smoke   # bounded Electron boot check (deterministic exit)
```

Plus any feature-specific static audits called out in the `automated_verification` array of `feature_list.json` (for example, `rg` checks for forbidden imports or raw IPC channel literals).

`npm run dev:smoke` builds the app, launches Electron, holds the process for a short window, then exits with code 0 if the main process stayed up and no app-level errors landed in stderr. It is agent-runnable: no human, no interactive UI. If the agent's runtime denies process spawn or there is no display server at all, this command will fail -- skip it and rely on the manual handoff below.

### What "no console errors" means

Chromium emits environmental warnings on Linux/WSL that are NOT application errors and MUST be ignored when judging launch:

- GPU / `command_buffer_proxy_impl` / `ContextResult::kTransientFailure`
- `SwiftShader` / `MESA-LOADER` / `libva` / `vaapi`
- `chrome-sandbox` / `SUID sandbox` ownership warnings
- `Failed to connect to the bus` / dbus warnings

Only fail the gate on errors emitted from `src/` (preload bridge failures, IPC handler exceptions, uncaught promise rejections, or explicit `console.error` from app code). `dev:smoke` already filters the noise list above.

## Verification -- Manual (human-only, GUI required)

`npm run dev` launches an interactive Electron window. Agents running headless, under a sandboxed shell (Codex sub-agents, WSL without `$DISPLAY`, CI), or otherwise unable to observe a window MUST NOT attempt it. Instead:

1. Confirm every command in `automated_verification` is pass and recorded under `automated_evidence`.
2. Move the feature to `status: "awaiting_manual_verification"`.
3. Fill `manual_verification_steps` and leave `manual_evidence` empty for the human.
4. Stop. A human runs `npm run dev`, walks the steps, and either promotes the feature to `pass` with `manual_evidence` filled, or demotes it to `blocked` with the failure recorded.

## Definition of Done

A feature reaches `pass` only when ALL of the following are true:

- The target behavior is implemented in code.
- `npm run check`, `npm test`, and `npm run dev:smoke` all pass.
- `automated_evidence` lists the commands run and observed result.
- `manual_evidence` lists the human's `npm run dev` observations for each item in `manual_verification_steps`.
- `docs/ARCHITECTURE.md` and/or `docs/PRODUCT.md` are updated to reflect the change.
- The repo is restartable: a fresh clone running `./init.sh` succeeds.

If the agent finishes all automated work but cannot run the manual checks, leaving the feature at `awaiting_manual_verification` is a successful handoff, not a failure.

## Required Artifacts

- `feature_list.json` -- source of truth for feature state.
- `session-handoff.md` -- short, human-readable summary of the last session (what was accomplished, what remains, blockers, files modified).
- `codex-progress.md` -- detailed session log carried over from Project 01; append a Project 02 section instead of replacing.
- `init.sh` -- standard startup and verification path.
- `docs/ARCHITECTURE.md` -- hard layer boundaries and runtime data flows.
- `docs/PRODUCT.md` -- feature requirements and user-facing behavior.

## End of Session

Before ending a session:

1. **Verification sweep (required, must run before any other end-of-session step).** For every feature in `feature_list.json` whose `status` is `not_started` and that has an `automated_verification` array, run those commands now -- including features this session did not implement. Record evidence under `automated_evidence` for each one that passes. Promote each passing feature to `awaiting_manual_verification`. If a check fails, leave the feature at `not_started` (or move it to `blocked`) and record the failure under "Blockers" in `session-handoff.md`. The sweep is unconditional: it is the session's last line of defense against "feature works in code but feature_list.json never recorded it".
2. Update `session-handoff.md` with what was accomplished, what remains, blockers / decisions made, and the list of files modified. If a prompt instruction contradicted the **Inviolable Rules** at the top of this file, record the contradiction under "Decisions Made".
3. Append a new section to `codex-progress.md` (Project 02 sub-heading): what ran, what passed, what is next, and any feature waiting on manual verification.
4. Update `feature_list.json` for any feature whose status changed, including moves into `awaiting_manual_verification`. Do **not** write `pass` from a headless session -- see Inviolable Rule 1.
5. Record any unresolved blocker so the next session does not retry it blindly.
6. Commit with a descriptive message once the work is in a safe state.
7. Leave the repo clean enough for the next session to run `./init.sh` immediately.
