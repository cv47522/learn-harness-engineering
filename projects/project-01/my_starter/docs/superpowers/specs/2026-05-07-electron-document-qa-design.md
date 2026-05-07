# Electron Document Q&A Design

## Goal

Build a local Electron app that shows documents from this project folder and
answers questions using deterministic search over supported text documents.
The first version must work without API keys, network access, or external LLM
services.

## Scope

The app supports text-native documents only:

- Markdown files (`.md`, `.markdown`)

- Plain text files (`.txt`, `.text`)

The app scans `data/sample-documents` on startup, imports supported files, and
indexes them automatically. Manual file or folder import remains part of the UI
surface, but the startup scan is the primary path for this starter.

PDF, Word, HTML, image OCR, and arbitrary binary file extraction are out of
scope for the first version.

## Architecture

Use Electron, React, TypeScript, and Vite. Follow the nearby starter project
shape:

- Electron main process owns filesystem access, persistence, document loading,
  indexing, and question answering.

- Preload exposes a small typed API under `window.knowledgeBase`.

- React renderer owns state, pane layout, user interactions, and presentation.

- Shared TypeScript types define the IPC contract between main, preload, and
  renderer code.

Services are separated by responsibility:

- `PersistenceService` reads and writes app data. In development it may use a
  project-local data directory; in packaged Electron it should use Electron's
  user data path.

- `DocumentService` scans startup folders, validates supported extensions,
  imports document content, stores metadata, and returns document details.

- `IndexingService` chunks document text at paragraph boundaries and stores
  chunk metadata for retrieval.

- `QaService` scores chunks against question tokens, builds an extractive
  answer from the best matches, and returns citations with every grounded
  answer.

## Data Flow

Startup flow:

1. Main process creates persistence, document, indexing, and Q&A services.
2. `DocumentService` scans `data/sample-documents` for supported files.
3. New or changed files are imported into local app data.
4. `IndexingService` chunks imported documents.
5. Renderer loads documents and status through preload IPC.

Question flow:

1. User enters a question in the right pane.
2. Renderer sends the question through `window.knowledgeBase.qa.ask`.
3. `QaService` tokenizes the question and scores indexed chunks.
4. The top matching chunks produce a concise deterministic answer.
5. The response includes citations with document id, title, chunk index, and
   excerpt.
6. Renderer displays the answer and citations. Selecting a citation selects the
   cited document in the reader.

## Retrieval And Answers

Retrieval is deterministic and local. It uses normalized token overlap rather
than generative model output. The ranking should ignore very short tokens and
common stop words, count repeated meaningful matches conservatively, and prefer
chunks with more distinct query term matches.

Answers are extractive summaries assembled from the highest-scoring passages.
The app must not invent information. If no chunk has a meaningful score, it
returns a no-match answer that clearly says no relevant passage was found.

Every grounded answer includes citations. Citations show the source document,
chunk number, and excerpt. The first version does not need exact line-number or
character-offset navigation.

## UI

Use a three-pane workspace:

- Left pane: document list, document count, refresh/import controls, and
  indexing status.

- Center pane: selected document title, filename, size, import metadata, and
  scrollable document content.

- Right pane: question input, ask button, latest answer, citations, and recent
  Q&A history.

The app opens directly into the workspace. It should not include a landing
page. Visual style should be utilitarian and document-focused: neutral
backgrounds, clear pane boundaries, compact controls, readable typography, and
no decorative hero content.

Markdown may render as plain readable text in the first version. A rich
Markdown renderer is not required.

## Error Handling

Unsupported files are ignored during startup folder scanning. Manual import of
unsupported files returns a clear error message.

File read, write, and parse failures should be caught in the main process and
reported to the renderer as user-visible errors. Electron should not crash
because a single document cannot be loaded.

Empty document sets show an empty state. Questions asked before indexing is
ready should produce a clear message telling the user that documents are still
loading or need to be indexed.

## Testing

Use TypeScript checking and Vitest. Add focused tests for:

- Supported document extension filtering.

- Startup scan import behavior.

- Paragraph chunking and chunk metadata.

- Deterministic retrieval ranking.

- No-match answer behavior.

- Citation construction for grounded answers.

The implementation is complete when `npm run check` and `npm test` pass.
