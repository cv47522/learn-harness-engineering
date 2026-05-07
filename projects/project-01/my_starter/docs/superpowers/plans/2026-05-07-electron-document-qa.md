# Electron Document Q&A Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local Electron app that loads text documents from this starter folder, shows them in a three-pane workspace, and answers questions with deterministic citations.

**Architecture:** Start from the sibling `../starter` Electron, React, TypeScript, and Vite scaffold. Keep filesystem and retrieval logic in main-process services, expose typed IPC through preload, and keep the renderer focused on workspace state and presentation.

**Tech Stack:** Electron 33, React 18, TypeScript 5.7, Vite 6, Vitest 2.

---

## File Structure

- Create from scaffold: `package.json`, `tsconfig.json`, `tsconfig.node.json`,
  `vite.config.ts`, `scripts/dev.js`, `data/sample-documents/*`, and `src/*`.
- Modify: `src/shared/types.ts` for startup scan, document content, errors,
  citation selection, and typed API contracts.
- Modify: `src/services/persistence-service.ts` for test-friendly data paths and
  safe reads.
- Modify: `src/services/document-service.ts` for supported extension filtering,
  startup scanning, duplicate detection, content access, and user-visible import
  errors.
- Modify: `src/services/indexing-service.ts` for stable chunking, index rebuilds,
  status reporting, and chunk metadata.
- Modify: `src/services/qa-service.ts` to remove mock answer patterns and build
  deterministic extractive answers from scored chunks.
- Modify: `src/main/main.ts` and `src/main/ipc-handlers.ts` to initialize
  startup documents and expose content/status operations.
- Modify: `src/preload/preload.ts` and `src/renderer/types.d.ts` to match the
  final IPC surface.
- Modify: `src/renderer/App.tsx` and component files for the three-pane UI,
  error states, Q&A history, and clickable citations.
- Create tests under `src/services/*.test.ts` for document filtering, startup
  scan import, chunking, retrieval ranking, no-match answers, and citations.

---

### Task 1: Scaffold The Electron App

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `scripts/dev.js`
- Create: `data/sample-documents/design-notes.md`
- Create: `data/sample-documents/meeting-summary.txt`
- Create: `data/sample-documents/retrieval-plan.md`
- Create: `src/main/main.ts`
- Create: `src/main/ipc-handlers.ts`
- Create: `src/preload/preload.ts`
- Create: `src/renderer/index.html`
- Create: `src/renderer/main.tsx`
- Create: `src/renderer/App.tsx`
- Create: `src/renderer/components/*`
- Create: `src/services/*`
- Create: `src/shared/types.ts`

- [ ] **Step 1: Copy the baseline scaffold**

Run:

```bash
cp -R ../starter/package.json ../starter/tsconfig.json \
  ../starter/tsconfig.node.json ../starter/vite.config.ts \
  ../starter/scripts ../starter/data ../starter/src .
```

Expected: the listed files and directories now exist in `my_starter`.

- [ ] **Step 2: Check the copied baseline**

Run:

```bash
npm install
npm run check
```

Expected: dependencies install and TypeScript checking passes for the copied
baseline. If network access blocks `npm install`, rerun it with escalation.

- [ ] **Step 3: Commit the scaffold**

Run:

```bash
git add package.json package-lock.json tsconfig.json tsconfig.node.json \
  vite.config.ts scripts data src
git commit -m "chore(app): scaffold Electron document workspace" \
  -m "- Added the Electron, React, TypeScript, and Vite starter scaffold so the app has a runnable baseline." \
  -m "- Included sample text documents so startup scanning can be tested without external files."
```

Expected: commit succeeds with only scaffold files.

---

### Task 2: Add Document Scanning And Import Tests

**Files:**
- Modify: `src/shared/types.ts`
- Modify: `src/services/document-service.ts`
- Test: `src/services/document-service.test.ts`

- [ ] **Step 1: Add document service tests**

Create `src/services/document-service.test.ts`:

```ts
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DocumentService } from './document-service';
import { PersistenceService } from './persistence-service';

let tempDir: string;
let sourceDir: string;
let service: DocumentService;

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-docs-'));
  sourceDir = path.join(tempDir, 'source');
  fs.mkdirSync(sourceDir, { recursive: true });
  service = new DocumentService(new PersistenceService(path.join(tempDir, 'app')));
});

afterEach(() => {
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('DocumentService', () => {
  it('accepts markdown and plain text files only', () => {
    expect(DocumentService.isSupportedDocument('notes.md')).toBe(true);
    expect(DocumentService.isSupportedDocument('notes.markdown')).toBe(true);
    expect(DocumentService.isSupportedDocument('notes.txt')).toBe(true);
    expect(DocumentService.isSupportedDocument('notes.text')).toBe(true);
    expect(DocumentService.isSupportedDocument('notes.pdf')).toBe(false);
    expect(DocumentService.isSupportedDocument('notes.docx')).toBe(false);
  });

  it('scans a startup folder and imports supported documents once', () => {
    fs.writeFileSync(path.join(sourceDir, 'design-notes.md'), '# Design\n\nLayered app', 'utf-8');
    fs.writeFileSync(path.join(sourceDir, 'meeting-summary.txt'), 'Meeting notes', 'utf-8');
    fs.writeFileSync(path.join(sourceDir, 'diagram.png'), 'not text', 'utf-8');

    const first = service.scanFolder(sourceDir);
    const second = service.scanFolder(sourceDir);

    expect(first.imported).toBe(2);
    expect(first.skipped).toBe(1);
    expect(second.imported).toBe(0);
    expect(second.skipped).toBe(1);
    expect(service.listDocuments()).toHaveLength(2);
  });

  it('returns stored document content for the reader pane', () => {
    const sourcePath = path.join(sourceDir, 'retrieval-plan.md');
    fs.writeFileSync(sourcePath, '# Retrieval\n\nKeyword matching', 'utf-8');

    const doc = service.importDocument(sourcePath);

    expect(service.getDocumentContent(doc.id)).toContain('Keyword matching');
  });
});
```

- [ ] **Step 2: Run the failing tests**

Run:

```bash
npm test -- src/services/document-service.test.ts
```

Expected: FAIL because `isSupportedDocument` and `scanFolder` do not exist.

- [ ] **Step 3: Extend shared types**

Update `src/shared/types.ts` with these additions:

```ts
export interface DocumentContent {
  document: Document;
  content: string;
}

export interface FolderScanResult {
  imported: number;
  skipped: number;
  errors: string[];
}
```

- [ ] **Step 4: Implement supported filtering and folder scan**

Update `src/services/document-service.ts`:

```ts
const SUPPORTED_EXTENSIONS = new Set(['.md', '.markdown', '.txt', '.text']);

export class DocumentService {
  static isSupportedDocument(filePath: string): boolean {
    return SUPPORTED_EXTENSIONS.has(path.extname(filePath).toLowerCase());
  }

  scanFolder(folderPath: string): FolderScanResult {
    if (!fs.existsSync(folderPath)) {
      return { imported: 0, skipped: 0, errors: [`Folder not found: ${folderPath}`] };
    }

    const docs = this.listDocuments();
    const knownSources = new Set(docs.map(doc => doc.sourcePath));
    const result: FolderScanResult = { imported: 0, skipped: 0, errors: [] };

    for (const entry of fs.readdirSync(folderPath, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const filePath = path.join(folderPath, entry.name);
      if (!DocumentService.isSupportedDocument(filePath)) {
        result.skipped += 1;
        continue;
      }
      if (knownSources.has(filePath)) {
        continue;
      }

      try {
        this.importDocument(filePath);
        knownSources.add(filePath);
        result.imported += 1;
      } catch (error) {
        result.errors.push(error instanceof Error ? error.message : String(error));
      }
    }

    return result;
  }
}
```

Also add `sourcePath?: string` to `Document` and set `sourcePath: filePath` in
`importDocument`.

- [ ] **Step 5: Run document tests**

Run:

```bash
npm test -- src/services/document-service.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit document scanning**

Run:

```bash
git add src/shared/types.ts src/services/document-service.ts \
  src/services/document-service.test.ts
git commit -m "feat(documents): scan local text documents" \
  -m "- Added supported extension filtering so startup imports stay limited to deterministic text sources." \
  -m "- Added folder scanning with duplicate detection so bundled documents load automatically without repeated imports." \
  -m "- Covered document filtering, startup scanning, and content reads with focused service tests."
```

Expected: commit succeeds.

---

### Task 3: Make Indexing Deterministic And Testable

**Files:**
- Modify: `src/services/indexing-service.ts`
- Test: `src/services/indexing-service.test.ts`

- [ ] **Step 1: Add indexing tests**

Create `src/services/indexing-service.test.ts`:

```ts
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DocumentService } from './document-service';
import { IndexingService } from './indexing-service';
import { PersistenceService } from './persistence-service';

let tempDir: string;
let persistence: PersistenceService;
let documents: DocumentService;
let indexing: IndexingService;

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-index-'));
  persistence = new PersistenceService(tempDir);
  documents = new DocumentService(persistence);
  indexing = new IndexingService(persistence);
});

afterEach(() => {
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('IndexingService', () => {
  it('chunks text at paragraph boundaries with stable metadata', async () => {
    const source = path.join(tempDir, 'notes.md');
    fs.writeFileSync(source, 'First paragraph.\n\nSecond paragraph with retrieval terms.', 'utf-8');
    const doc = documents.importDocument(source);

    await indexing.startIndexing(doc.id);
    const chunks = indexing.getChunksForDocument(doc.id);

    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toMatchObject({
      id: `${doc.id}:0`,
      documentId: doc.id,
      index: 0,
    });
    expect(chunks[0].metadata.wordCount).toBe('7');
  });

  it('marks documents indexed after a full index run', async () => {
    const source = path.join(tempDir, 'meeting.txt');
    fs.writeFileSync(source, 'Meeting notes about citations.', 'utf-8');
    const doc = documents.importDocument(source);

    const status = await indexing.startIndexing();

    expect(status.status).toBe('ready');
    expect(status.currentIndexed).toBe(1);
    expect(documents.getDocument(doc.id)?.status).toBe('indexed');
  });
});
```

- [ ] **Step 2: Run the failing indexing tests**

Run:

```bash
npm test -- src/services/indexing-service.test.ts
```

Expected: FAIL because chunk ids are UUIDs and document metadata is not updated.

- [ ] **Step 3: Implement stable chunk ids and status updates**

Update `src/services/indexing-service.ts`:

```ts
private createChunk(documentId: string, index: number, content: string): Chunk {
  return {
    id: `${documentId}:${index}`,
    documentId,
    content,
    index,
    metadata: {
      charCount: String(content.length),
      wordCount: String(content.trim().split(/\s+/).filter(Boolean).length),
    },
  };
}
```

Inject `DocumentService` into `IndexingService` or update metadata through the
stored `documents-meta.json` after each document is indexed:

```ts
private markIndexed(documentId: string, chunkCount: number): void {
  const docs = this.persistence.readJson<Document[]>('documents-meta.json') ?? [];
  const updated = docs.map(doc =>
    doc.id === documentId ? { ...doc, status: 'indexed' as const, chunks: chunkCount } : doc
  );
  this.persistence.writeJson('documents-meta.json', updated);
}
```

Call `markIndexed(doc.id, chunks.length)` after writing each document's chunks.
When indexing a single document, also update `index-meta.json` for that
document so `getAllChunks()` can find it.

- [ ] **Step 4: Run indexing tests**

Run:

```bash
npm test -- src/services/indexing-service.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit indexing**

Run:

```bash
git add src/services/indexing-service.ts src/services/indexing-service.test.ts
git commit -m "feat(indexing): build stable local text chunks" \
  -m "- Added deterministic chunk identifiers so citations and tests can refer to stable source passages." \
  -m "- Updated document metadata during indexing so the workspace can show indexed status and chunk counts." \
  -m "- Covered paragraph chunking and index status behavior with service-level tests."
```

Expected: commit succeeds.

---

### Task 4: Replace Mock Q&A With Deterministic Retrieval

**Files:**
- Modify: `src/services/qa-service.ts`
- Test: `src/services/qa-service.test.ts`

- [ ] **Step 1: Add Q&A tests**

Create `src/services/qa-service.test.ts`:

```ts
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DocumentService } from './document-service';
import { IndexingService } from './indexing-service';
import { PersistenceService } from './persistence-service';
import { QaService } from './qa-service';

let tempDir: string;
let documents: DocumentService;
let indexing: IndexingService;
let qa: QaService;

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-qa-'));
  const persistence = new PersistenceService(tempDir);
  documents = new DocumentService(persistence);
  indexing = new IndexingService(persistence);
  qa = new QaService(persistence, indexing);
});

afterEach(() => {
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('QaService', () => {
  it('answers from the highest scoring matching chunks with citations', async () => {
    const source = path.join(tempDir, 'retrieval-plan.md');
    fs.writeFileSync(
      source,
      '# Retrieval\n\nKeyword retrieval ranks chunks by overlap and returns citations.',
      'utf-8'
    );
    documents.importDocument(source);
    await indexing.startIndexing();

    const response = await qa.ask('How does keyword retrieval rank citations?');

    expect(response.citations).toHaveLength(1);
    expect(response.citations[0].documentTitle).toBe('retrieval-plan');
    expect(response.answer).toContain('Keyword retrieval ranks chunks');
    expect(response.confidence).toBeGreaterThan(0.7);
  });

  it('returns a no-match answer instead of inventing information', async () => {
    const source = path.join(tempDir, 'meeting.txt');
    fs.writeFileSync(source, 'The team discussed local chunk storage.', 'utf-8');
    documents.importDocument(source);
    await indexing.startIndexing();

    const response = await qa.ask('What is the pricing model?');

    expect(response.citations).toHaveLength(0);
    expect(response.answer).toContain('No relevant passage was found');
    expect(response.confidence).toBe(0);
  });
});
```

- [ ] **Step 2: Run the failing Q&A tests**

Run:

```bash
npm test -- src/services/qa-service.test.ts
```

Expected: FAIL because the current service uses mock patterns and generic
fallbacks.

- [ ] **Step 3: Implement deterministic scoring**

Replace mock patterns in `src/services/qa-service.ts` with token scoring:

```ts
const STOP_WORDS = new Set([
  'about', 'after', 'also', 'and', 'are', 'but', 'for', 'from', 'has', 'how',
  'into', 'the', 'this', 'that', 'what', 'when', 'where', 'which', 'with',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.filter(token => token.length > 2 && !STOP_WORDS.has(token)) ?? [];
}

function scoreChunk(questionTokens: string[], chunk: Chunk): number {
  const contentTokens = new Set(tokenize(chunk.content));
  return new Set(questionTokens).size === 0
    ? 0
    : [...new Set(questionTokens)].filter(token => contentTokens.has(token)).length;
}
```

In `ask`, sort chunks by score descending, keep the top three with `score > 0`,
and build the answer:

```ts
if (relevant.length === 0) {
  const response: QAResponse = {
    answer: 'No relevant passage was found in the indexed documents.',
    citations: [],
    confidence: 0,
    timestamp: new Date().toISOString(),
  };
  this.saveToHistory(question, response);
  return response;
}

const answer = relevant
  .map(({ chunk }) => chunk.content.replace(/\s+/g, ' ').trim())
  .join('\n\n');
```

Create citations from the same relevant chunks and set confidence to
`Math.min(0.95, 0.55 + relevant.length * 0.15)`.

- [ ] **Step 4: Run Q&A tests**

Run:

```bash
npm test -- src/services/qa-service.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit Q&A retrieval**

Run:

```bash
git add src/services/qa-service.ts src/services/qa-service.test.ts
git commit -m "feat(qa): answer questions with local retrieval" \
  -m "- Replaced mock answer patterns with deterministic token scoring so answers come only from indexed text." \
  -m "- Returned no-match responses without citations so the app avoids unsupported claims." \
  -m "- Covered grounded answers, citations, and no-match behavior with focused tests."
```

Expected: commit succeeds.

---

### Task 5: Wire Startup Scan, Content IPC, And Renderer Types

**Files:**
- Modify: `src/shared/types.ts`
- Modify: `src/main/main.ts`
- Modify: `src/main/ipc-handlers.ts`
- Modify: `src/preload/preload.ts`
- Modify: `src/renderer/types.d.ts`

- [ ] **Step 1: Add IPC types and channels**

Update `src/shared/types.ts`:

```ts
export interface AppStatus {
  documentsLoaded: number;
  indexStatus: 'idle' | 'indexing' | 'ready' | 'error';
  lastActivity: string;
  errors: string[];
}

export const IPC_CHANNELS = {
  LIST_DOCUMENTS: 'documents:list',
  IMPORT_DOCUMENT: 'documents:import',
  GET_DOCUMENT: 'documents:get',
  GET_DOCUMENT_CONTENT: 'documents:content',
  DELETE_DOCUMENT: 'documents:delete',
  START_INDEXING: 'indexing:start',
  GET_INDEXING_STATUS: 'indexing:status',
  GET_CHUNKS: 'indexing:chunks',
  ASK_QUESTION: 'qa:ask',
  GET_HISTORY: 'qa:history',
  GET_STATUS: 'app:status',
} as const;
```

- [ ] **Step 2: Register startup scan and content handlers**

Update `src/main/main.ts` after service creation:

```ts
const sampleDocumentsDir = path.join(process.cwd(), 'data', 'sample-documents');
const scanResult = documentService.scanFolder(sampleDocumentsDir);
void indexingService.startIndexing();
```

Update `src/main/ipc-handlers.ts`:

```ts
ipcMain.handle(IPC_CHANNELS.GET_DOCUMENT_CONTENT, async (_event, id: string) => {
  return documentService.getDocumentContent(id);
});

ipcMain.handle(IPC_CHANNELS.GET_STATUS, async () => {
  const status = indexingService.getStatus();
  return {
    documentsLoaded: documentService.listDocuments().length,
    indexStatus: status.status,
    lastActivity: status.lastIndexed ?? '',
    errors: [],
  };
});
```

- [ ] **Step 3: Expose content and status in preload**

Update `src/preload/preload.ts`:

```ts
documents: {
  list: () => ipcRenderer.invoke(IPC_CHANNELS.LIST_DOCUMENTS),
  import: (filePath: string) => ipcRenderer.invoke(IPC_CHANNELS.IMPORT_DOCUMENT, filePath),
  get: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.GET_DOCUMENT, id),
  content: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.GET_DOCUMENT_CONTENT, id),
  delete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.DELETE_DOCUMENT, id),
},
app: {
  status: () => ipcRenderer.invoke(IPC_CHANNELS.GET_STATUS),
},
```

- [ ] **Step 4: Update renderer global types**

Update `src/renderer/types.d.ts` so `window.knowledgeBase.documents.content`
returns `Promise<string | null>` and `window.knowledgeBase.app.status` returns
`Promise<AppStatus>`.

- [ ] **Step 5: Run type check**

Run:

```bash
npm run check
```

Expected: PASS.

- [ ] **Step 6: Commit IPC wiring**

Run:

```bash
git add src/shared/types.ts src/main/main.ts src/main/ipc-handlers.ts \
  src/preload/preload.ts src/renderer/types.d.ts
git commit -m "feat(app): load and expose startup documents" \
  -m "- Wired startup scanning and indexing so bundled sample documents are available when the app opens." \
  -m "- Exposed document content and app status through typed IPC so the renderer does not touch the filesystem." \
  -m "- Updated preload and renderer contracts to keep cross-process calls explicit."
```

Expected: commit succeeds.

---

### Task 6: Build The Three-Pane Workspace

**Files:**
- Modify: `src/renderer/App.tsx`
- Modify: `src/renderer/components/DocumentList.tsx`
- Modify: `src/renderer/components/DocumentDetail.tsx`
- Modify: `src/renderer/components/QuestionPanel.tsx`
- Modify: `src/renderer/components/StatusBar.tsx`

- [ ] **Step 1: Update document detail to show content**

Change `DocumentDetail` props to include `content`:

```ts
interface Props {
  document: Document;
  content: string;
}
```

Render a scrollable `<pre>`:

```tsx
<pre style={{
  whiteSpace: 'pre-wrap',
  lineHeight: 1.6,
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  fontSize: '13px',
  margin: 0,
}}>
  {content}
</pre>
```

- [ ] **Step 2: Move Q&A into the right pane**

Update `QuestionPanel` props:

```ts
interface Props {
  onAsk: (question: string) => Promise<void>;
  response: QAResponse | null;
  history: QAHistory[];
  onSelectCitation: (documentId: string) => void;
  isAsking: boolean;
}
```

Render answer citations as buttons:

```tsx
{response?.citations.map(citation => (
  <button
    key={`${citation.documentId}:${citation.chunkIndex}`}
    type="button"
    onClick={() => onSelectCitation(citation.documentId)}
  >
    {citation.documentTitle} · chunk {citation.chunkIndex}
  </button>
))}
```

- [ ] **Step 3: Update App state and layout**

In `App.tsx`, add state for selected content, history, errors, and asking:

```ts
const [selectedContent, setSelectedContent] = useState('');
const [history, setHistory] = useState<QAHistory[]>([]);
const [error, setError] = useState<string | null>(null);
const [isAsking, setIsAsking] = useState(false);
```

On startup, call `refreshDocuments()` inside `useEffect`. When selecting a
document, load content via `window.knowledgeBase.documents.content(doc.id)`.
When selecting a citation, find and select that document.

- [ ] **Step 4: Apply three-pane sizing**

Use CSS-in-JS or a small stylesheet so the app layout is:

```tsx
<div style={{ display: 'grid', gridTemplateColumns: '280px minmax(360px, 1fr) 360px', height: '100vh' }}>
  <aside>{/* documents */}</aside>
  <main>{/* reader */}</main>
  <aside>{/* Q&A */}</aside>
</div>
```

Use neutral colors such as `#f7f8fa`, `#ffffff`, `#d8dde6`, `#111827`,
`#374151`, and `#2563eb`. Keep pane borders visible and text compact.

- [ ] **Step 5: Run type check**

Run:

```bash
npm run check
```

Expected: PASS.

- [ ] **Step 6: Commit workspace UI**

Run:

```bash
git add src/renderer/App.tsx src/renderer/components/DocumentList.tsx \
  src/renderer/components/DocumentDetail.tsx \
  src/renderer/components/QuestionPanel.tsx \
  src/renderer/components/StatusBar.tsx
git commit -m "feat(ui): add three-pane document Q&A workspace" \
  -m "- Added a document list, reader pane, and Q&A pane so users can compare answers with source text." \
  -m "- Made citations select their source document so grounded answers stay connected to the reader." \
  -m "- Added loading, empty, and error states for startup scans, indexing, and question answering."
```

Expected: commit succeeds.

---

### Task 7: Verify The Complete App

**Files:**
- Modify if needed: files changed in prior tasks only

- [ ] **Step 1: Run the full test suite**

Run:

```bash
npm test
```

Expected: all Vitest tests pass.

- [ ] **Step 2: Run TypeScript checks**

Run:

```bash
npm run check
```

Expected: renderer and main-process TypeScript checks pass.

- [ ] **Step 3: Build the app**

Run:

```bash
npm run build
```

Expected: Vite and TypeScript build complete without errors.

- [ ] **Step 4: Start the dev app**

Run:

```bash
npm run dev
```

Expected: Electron opens the workspace and automatically lists
`design-notes.md`, `meeting-summary.txt`, and `retrieval-plan.md`.

- [ ] **Step 5: Manual behavior check**

In the app:

1. Select `retrieval-plan.md`.
2. Confirm the center pane shows its text content.
3. Ask `How does keyword retrieval rank chunks?`.
4. Confirm the answer quotes or extracts from the retrieval plan.
5. Confirm at least one citation appears.
6. Click the citation and confirm the cited document is selected.
7. Ask `What is the pricing model?`.
8. Confirm the app says no relevant passage was found.

- [ ] **Step 6: Commit final verification fixes**

If verification required changes, run:

```bash
git add <changed-files>
git commit -m "fix(app): polish document Q&A verification issues" \
  -m "- Fixed issues found during full app verification so startup loading, retrieval, and citations behave consistently." \
  -m "- Re-ran tests, type checks, and build to confirm the Electron app remains runnable."
```

Expected: no commit is needed if verification found no issues.

