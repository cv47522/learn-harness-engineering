# Architecture -- Project 02: Knowledge Base Electron App

## System Overview

The Knowledge Base is an Electron desktop application built with TypeScript and React. Project 02 carries forward the Project 01 baseline (window launch, document list, question panel, data directory) and adds document import via file picker, full-content viewing, document deletion, and on-startup refresh so imported documents persist across restarts.

This file has two purposes:

1. **Define the four strict layer boundaries** that all code must respect. Violations are the most common cause of agent-introduced bugs in this project.
2. **Document the runtime data flows** (import, content retrieval, delete) so an agent can trace any user-visible action down to a service call without reading every file.

## Layer Diagram

```
+-----------------------------------------------------------+
|                     Renderer (React)                       |
|  App.tsx -> DocumentList, DocumentDetail, ImportPanel,    |
|             QuestionPanel, StatusBar                       |
+-----------------------------------------------------------+
         |  window.knowledgeBase.* (typed IPC bridge)
+-----------------------------------------------------------+
|                     Preload Script                         |
|  contextBridge.exposeInMainWorld -> documents, indexing,  |
|                                     qa, app                |
+-----------------------------------------------------------+
         |  ipcRenderer.invoke(IPC_CHANNELS.*)
+-----------------------------------------------------------+
|                     Main Process                           |
|  main.ts -> createWindow(), initializeServices()          |
|  ipc-handlers.ts -> registerIpcHandlers()                  |
+-----------------------------------------------------------+
         |  Service method calls
+-----------------------------------------------------------+
|                     Services Layer                         |
|  DocumentService | IndexingService | QaService             |
|  PersistenceService (filesystem I/O)                       |
+-----------------------------------------------------------+
```

## Layers

### Main process (`src/main/`)

- Owns the `BrowserWindow` lifecycle and Inter-Process Communication (IPC) handler registration (`registerIpcHandlers`).
- Imports services but never renderer code.
- All filesystem access in this project happens here, via services.
- Constructs all services with dependency injection at startup.

### Preload (`src/preload/`)

- The ONLY bridge between main and renderer.
- Uses `contextBridge.exposeInMainWorld` to expose typed APIs under `window.knowledgeBase`.
- Never imports React, renderer code, or Node APIs the renderer must not see directly.

The current bridge surface (see `src/preload/preload.ts`):

```typescript
window.knowledgeBase = {
  documents: { list, import, get, content, delete },
  indexing:  { start, status, chunks },
  qa:        { ask, history },
  app:       { status },
}
```

### Renderer (`src/renderer/`)

- React 18 + TypeScript UI bundled by Vite.
- Talks to the main process exclusively through `window.knowledgeBase`.
- Never imports `fs`, `path`, `electron`, or any other Node module.
- Type declarations for the bridge live in `src/renderer/types.d.ts`.

Component map:

- `App.tsx` -- Root layout with three-column grid (document list, import/detail, Q&A), selection state, and mount-time `refreshWorkspace()`.
- `DocumentList` -- Sidebar listing of imported documents with empty state.
- `DocumentDetail` -- Renders metadata, loads full text content over `documents:content`, shows the chunk toggle, exposes "Index document", and exposes a renderer-side delete button.
- `ImportPanel` -- Primary inline file picker for `.txt` and `.md` imports. It extracts the selected file path in the renderer and forwards it to the main process through `window.knowledgeBase.documents.import(...)`.
- `QuestionPanel` -- Text input + Ask button with citation list.
- `StatusBar` -- Shows index status and document count.

### Services (`src/services/`)

- Pure TypeScript business logic running inside the main process.
- May import from `src/shared/` but never from `src/renderer/`.
- Receive `PersistenceService` via constructor injection so they remain unit-testable without launching Electron.

Services in this project:

- `PersistenceService` -- Low-level JSON/text file I/O. Creates `dataDir/`, `documents/`, and `index/` up front; other subdirectories are created on demand by `writeJson` / `writeText`.
- `DocumentService` -- Document CRUD: import, list, get, get content, delete (including cleanup of stored copy, content file, chunks file, and index-meta entry). Also offers a `scanFolder` helper for bulk import (not yet exposed over IPC).
- `IndexingService` -- Paragraph-aware chunking (~500 chars) and index management.
- `QaService` -- Mock Q&A with keyword-based retrieval and citations.

## Cross-Cutting Rules

- IPC channel names live exactly once, in `src/shared/types.ts` as the `IPC_CHANNELS` constant. The main handler, the preload bridge, and the renderer call site must all reference that constant -- no string literals.
- New IPC channels follow the pattern `namespace:action` (e.g., `documents:import`, `documents:content`).
- TypeScript strict mode is enabled. Do not add `any` without a comment explaining why.
- Use named exports. No default exports.
- Async only: services and IPC handlers return Promises. The renderer never performs synchronous I/O.
- `PersistenceService.ensureDirectories()` must be the only code that creates the managed root directories (`dataDir`, `documents/`, `index/`). Subdirectories (`content/`, `chunks/`) are created on demand by `writeJson` / `writeText` and must NOT be `mkdirSync`'d elsewhere.

## Import Flow

The document import flow demonstrates the full IPC data path:

```
1. User chooses a file in `ImportPanel`
2. `ImportPanel` reads `file.path` from the selected Electron-backed file object
3. `ImportPanel` calls its renderer callback with the source path
4. `App.tsx` calls `window.knowledgeBase.documents.import(file.path)`
5. Preload bridge invokes ipcRenderer.invoke(IPC_CHANNELS.IMPORT_DOCUMENT, filePath)
   (channel name: 'documents:import')
6. ipc-handlers.ts delegates to DocumentService.importDocument(filePath)
7. DocumentService:
   a. Validates the file exists and the extension is supported
   b. Reads file content and stats and computes a sha256 source hash
   c. Creates a Document metadata object (id, storedFilename, sourceHash, etc.)
   d. Copies the source into knowledge-base-data/documents/<storedFilename>
   e. Stores extracted text at knowledge-base-data/content/<id>.txt
   f. Appends to documents-meta.json
8. Result flows back through IPC
9. App.tsx calls refreshWorkspace(imported.id) to update list + selection
10. DocumentList re-renders with the new document selected
```

## Content Retrieval Flow

Document content viewing uses a dedicated IPC channel so list views stay small:

```
1. User selects a document in DocumentList
2. `App.tsx` stores the selected `Document` metadata in renderer state
3. `DocumentDetail` reacts to `document.id` changes and calls `window.knowledgeBase.documents.content(id)`
4. Preload invokes ipcRenderer.invoke(IPC_CHANNELS.GET_DOCUMENT_CONTENT, id)
   (channel name: 'documents:content')
5. `ipc-handlers` delegates to `DocumentService.getDocumentContent(id)`
6. `PersistenceService` reads `content/<id>.txt` and returns the text
7. Content flows back to the renderer and is rendered in `DocumentDetail`'s pre-wrap viewer
```

## Delete Flow

Deleting a document reuses the document service path so renderer state stays thin:

```
1. User clicks Delete in `DocumentDetail`
2. `DocumentDetail` calls `window.knowledgeBase.documents.delete(id)`
3. Preload invokes ipcRenderer.invoke(IPC_CHANNELS.DELETE_DOCUMENT, id)
   (channel name: 'documents:delete')
4. `ipc-handlers` delegates to `DocumentService.deleteDocument(id)`
5. `DocumentService` removes:
   - the copied source file under documents/<storedFilename>
   - the extracted content file content/<id>.txt
   - the chunk file chunks/<id>.json (if present)
   - the document's entry in index-meta.json (if present)
   - the document's row in documents-meta.json
6. `App.tsx` refreshes the workspace and clears the current selection if needed
```

## Data Layout

All persistent state lives under `app.getPath('userData')/knowledge-base-data/`. Layout reflects what the services actually write today:

```
knowledge-base-data/
  documents/                # Created up front by PersistenceService
    <storedFilename>        # Copy of each imported source file, named <uuid><ext>
  index/                    # Created up front by PersistenceService (reserved)
  content/                  # Created on demand by writeText
    <doc-id>.txt            # Extracted text content per document
  chunks/                   # Created on demand by writeJson
    <doc-id>.json           # Chunk array per document
  documents-meta.json       # Document metadata array (DocumentService)
  index-meta.json           # documentId -> chunkId[] (IndexingService / DocumentService)
  index-state.json          # IndexingService runtime status snapshot
  qa-history.json           # Q&A interaction log (QaService)
```

If a future change moves any of these paths (for example, nesting `index-meta.json` inside `index/`), the change MUST land in one commit together with the relevant service code and tests.
