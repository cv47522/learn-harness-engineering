# Architecture -- Project 01

This Electron app has four strict layers. Code must respect these
boundaries; violations are the most common cause of agent-introduced
bugs in this project.

## Layers

### Main process (`src/main/`)

- Owns the `BrowserWindow` lifecycle and Inter-Process Communication (IPC) handler registration.
- Imports services but never renderer code.
- All filesystem access in this project happens here, via services.

### Preload (`src/preload/`)

- The ONLY bridge between main and renderer.
- Uses `contextBridge.exposeInMainWorld` to expose typed APIs under
  `window.knowledgeBase`.
- Never imports React, renderer code, or Node APIs the renderer must
  not see directly.

### Renderer (`src/renderer/`)

- React + TypeScript UI layer.
- Talks to the main process exclusively through `window.knowledgeBase`.
- Never imports `fs`, `path`, `electron`, or any other Node module.
- Type declarations for the bridge live in `src/renderer/types.d.ts`.

### Services (`src/services/`)

- Pure TypeScript business logic running inside the main process.
- May import from `src/shared/` but never from `src/renderer/`.
- Receive `PersistenceService` via constructor injection so they
  remain unit-testable without launching Electron.

## Cross-Cutting Rules

- IPC channel names live exactly once, in `src/shared/types.ts` as
  the `IPC_CHANNELS` constant. The main handler, the preload bridge,
  and the renderer call site must all reference that constant -- no
  string literals.
- TypeScript strict mode is enabled. Do not add `any` without a
  comment explaining why.
- Use named exports. No default exports.
- Async only: services and IPC handlers return Promises. The
  renderer never performs synchronous I/O.

## Data Layout

All persistent state is a plain file under
`app.getPath('userData')/knowledge-base-data/`:

- `documents/` -- raw text documents.
- `index/` -- chunk and embedding artifacts (later projects).
- Top-level JSON files for QA state and settings.

`PersistenceService.ensureDirectories()` must be the only code that
creates these paths.
