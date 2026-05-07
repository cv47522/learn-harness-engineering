# Window Launch Design

## Goal

Repair the existing Electron launch path so the app opens a
`1200x800` BrowserWindow with the required preload and security
settings while treating startup side effects as part of launch.
Sample-document scanning, initial indexing, and user-data directory
setup must not prevent the window from opening; any failures must be
reported through app status instead.

## Scope

This design covers only the `window-launch` feature from
`feature_list.json`.

Included:

- Main-process startup orchestration in `src/main/main.ts`
- Service initialization required for launch
- Error capture for startup side effects
- Launch verification for window configuration and clean startup

Excluded:

- Document list rendering behavior
- Question submission behavior
- Broader refactors of services unrelated to launch
- New product features outside first-load startup

## Existing Context

The current repository already has the four-layer Electron structure
required by `docs/ARCHITECTURE.md`:

- `src/main/` owns app lifecycle and IPC registration
- `src/preload/` exposes `window.knowledgeBase`
- `src/renderer/` renders the React UI
- `src/services/` owns filesystem-backed business logic

`./init.sh` currently passes, so the baseline is not a broken build.
The remaining risk for `window-launch` is runtime behavior: launch
configuration, startup side effects, and whether those side effects
can interfere with first window creation or surface errors only after
the app is already running.

## Chosen Approach

Use a minimal repair of the existing startup shape instead of a
rewrite.

- Keep `src/main/main.ts` as the owner of Electron readiness and
  `BrowserWindow` creation.
- Keep filesystem responsibilities inside services.
- Make startup side effects explicit and bounded during launch.
- Ensure startup failures are collected into a structured error list
  used by `GET_STATUS`, rather than crashing window creation.

This approach preserves the existing architecture and minimizes the
chance of scope creep while still making launch behavior testable.

## Startup Architecture

The launch sequence should be:

1. `app.whenReady()` fires.
2. Main creates the persistence-backed services.
3. Persistence ensures the data directory exists under
   `app.getPath('userData')/knowledge-base-data/`.
4. Main runs launch-time side effects:
   - scan `data/sample-documents/`
   - start initial indexing
5. Main collects any startup errors from those side effects.
6. Main registers IPC handlers with the initialized services and
   startup error state.
7. Main creates the BrowserWindow and loads the renderer.

This preserves one startup entry point and keeps the renderer free of
filesystem concerns.

## Component Responsibilities

### `src/main/main.ts`

- Own Electron lifecycle hooks.
- Construct `PersistenceService`, `DocumentService`,
  `IndexingService`, and `QaService`.
- Coordinate startup side effects.
- Create the BrowserWindow with required launch settings.
- Ensure launch continues even when side effects produce recoverable
  errors.

### `src/services/persistence-service.ts`

- Remain the only code that creates the data, documents, and index
  directories.
- Expose the user-data-backed paths needed by higher services.
- Avoid moving directory creation into `main.ts` or renderer code.

### `src/main/ipc-handlers.ts`

- Surface startup errors through `IPC_CHANNELS.GET_STATUS`.
- Continue exposing app status without leaking service internals to
  the renderer.

### `src/preload/preload.ts`

- Remain a thin bridge over shared IPC channels.
- Carry no launch orchestration or direct filesystem logic.

## Window Requirements

Launch is considered correct only if the created BrowserWindow uses:

- `width: 1200`
- `height: 800`
- preload script from the compiled preload bundle
- `contextIsolation: true`
- `nodeIntegration: false`

The app may keep additional safeguards like `minWidth` and
`minHeight`, but those are secondary to the required harness checks.

## Side-Effect Policy

Sample-document scanning and initial indexing are part of launch for
this feature because they can affect what the user sees immediately
after first paint.

Rules:

- Missing sample data must not prevent the window from opening.
- Scan or indexing failures must be captured in startup errors.
- Recoverable startup failures must degrade app status, not crash the
  Electron process.
- If startup work succeeds, launch should continue with no errors and
  with services ready for renderer requests.

## Error Handling

Startup should distinguish between fatal and recoverable failures.

Recoverable failures:

- sample-documents folder missing
- sample scan read/import failures
- initial indexing failure for available documents

Recoverable failures are appended to `startupErrors` and exposed via
`app.status()`.

Fatal failures:

- inability to initialize the persistence-backed service graph needed
  for IPC and renderer startup
- inability to create the BrowserWindow

Fatal failures may abort launch because the app cannot function at
all.

## Testing Strategy

Follow TDD for the feature work.

1. Add a focused failing test around launch behavior before changing
   production code.
2. Verify the test fails for the expected reason.
3. Implement the smallest main-process changes needed.
4. Re-run the targeted test until it passes.
5. Re-run broader verification.

Test coverage should check:

- BrowserWindow launch config uses `1200x800`
- secure `webPreferences` are present
- startup orchestration captures side-effect errors instead of
  throwing them away or crashing launch

## Verification Plan

Required evidence for marking `window-launch` as passing:

- `./init.sh` passes
- `npm run check` passes
- `npm test` passes
- `npm run dev` launches the Electron window
- observed launch has no console errors during startup flow

After successful verification:

- update `feature_list.json` for `window-launch`
- record commands and outcomes in `codex-progress.md`

## Risks And Constraints

- The current `scripts/dev.js` path builds static renderer assets
  before opening Electron, so launch behavior must be validated
  against that workflow rather than a live Vite dev server.
- Startup services are synchronous in places; changes should not
  introduce renderer-layer imports or bypass the preload bridge.
- This feature must not absorb document-list or question-panel fixes
  unless they are direct launch blockers.
