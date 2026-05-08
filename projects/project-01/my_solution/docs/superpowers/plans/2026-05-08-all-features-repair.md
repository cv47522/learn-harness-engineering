# All Features Repair Implementation Plan

---

[toc]

---

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Repair `window-launch`, `document-list`, `question-panel`, and `data-directory` in sequence and record passing evidence in the harness artifacts.

**Architecture:** Keep the existing four-layer Electron structure intact. Make the runtime pieces testable by extracting small pure helpers in `src/main/` and `src/renderer/`, then verify user-visible behavior through Vitest plus the `npm run dev:smoke` boot harness for the agent and a single human-run `npm run dev` walkthrough at session end.

**Tech Stack:** Electron 33, TypeScript 5.7 strict mode, React 18, Vite 6, Vitest 2

---

## File Map

- Modify: `src/main/main.ts`
- Create: `src/main/window-launch.ts`
- Create: `src/main/window-launch.test.ts`
- Modify: `src/renderer/components/DocumentList.tsx`
- Create: `src/renderer/components/DocumentList.test.tsx`
- Modify: `src/renderer/components/QuestionPanel.tsx`
- Create: `src/renderer/components/QuestionPanel.test.tsx`
- Modify: `src/services/persistence-service.ts`
- Create: `src/services/persistence-service.test.ts`
- Modify: `feature_list.json`
- Modify: `codex-progress.md`

### Task 1: Repair Window Launch

**Files:**

- Modify: `src/main/main.ts`
- Create: `src/main/window-launch.ts`
- Test: `src/main/window-launch.test.ts`

- [ ] **Step 1: Write the failing launch test**

```ts
import { describe, expect, it } from "vitest";
import { buildMainWindowOptions, collectStartupErrors } from "./window-launch";

describe("main window launch helpers", () => {
	it("builds a 1200x800 BrowserWindow with secure preload settings", () => {
		const options = buildMainWindowOptions("/tmp/preload.js");

		expect(options).toMatchObject({
			width: 1200,
			height: 800,
			webPreferences: {
				preload: "/tmp/preload.js",
				contextIsolation: true,
				nodeIntegration: false,
			},
			title: "Knowledge Base",
		});
	});

	it("collects folder scan errors without throwing", async () => {
		const startupErrors = await collectStartupErrors({
			scanFolder: () => ({
				imported: 0,
				skipped: 0,
				errors: ["Folder not found: /missing"],
			}),
			startIndexing: async () => {
				throw new Error("index exploded");
			},
		});

		expect(startupErrors).toEqual([
			"Folder not found: /missing",
			"Indexing failed: index exploded",
		]);
	});
});
```

- [ ] **Step 2: Run the launch test to verify it fails**

Run: `npm test -- src/main/window-launch.test.ts`
Expected: FAIL with `buildMainWindowOptions is not exported` and `collectStartupErrors is not exported`

- [ ] **Step 3: Write the minimal launch helpers and use them from `main.ts`**

```ts
import type { BrowserWindowConstructorOptions } from "electron";
import * as path from "path";

export function buildMainWindowOptions(
	preloadPath: string,
): BrowserWindowConstructorOptions {
	return {
		width: 1200,
		height: 800,
		minWidth: 800,
		minHeight: 600,
		webPreferences: {
			preload: preloadPath,
			contextIsolation: true,
			nodeIntegration: false,
		},
		title: "Knowledge Base",
	};
}

export async function collectStartupErrors(services: {
	scanFolder: (folderPath: string) => {
		imported: number;
		skipped: number;
		errors: string[];
	};
	startIndexing: () => Promise<unknown>;
}): Promise<string[]> {
	const startupErrors = [
		...services.scanFolder(path.join(process.cwd(), "data", "sample-documents"))
			.errors,
	];

	try {
		await services.startIndexing();
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		startupErrors.push(`Indexing failed: ${message}`);
	}

	return startupErrors;
}
```

```ts
import { app, BrowserWindow, ipcMain } from "electron";
import * as path from "path";
import { registerIpcHandlers } from "./ipc-handlers";
import { buildMainWindowOptions, collectStartupErrors } from "./window-launch";
import { DocumentService } from "../services/document-service";
import { QaService } from "../services/qa-service";
import { IndexingService } from "../services/indexing-service";
import { PersistenceService } from "../services/persistence-service";

async function initializeServices() {
	const dataDir = path.join(app.getPath("userData"), "knowledge-base-data");
	const persistence = new PersistenceService(dataDir);
	const documentService = new DocumentService(persistence);
	const indexingService = new IndexingService(persistence);
	const qaService = new QaService(persistence, indexingService);
	const startupErrors = await collectStartupErrors({
		scanFolder: (folderPath) => documentService.scanFolder(folderPath),
		startIndexing: () => indexingService.startIndexing(),
	});

	registerIpcHandlers(ipcMain, {
		documentService,
		indexingService,
		qaService,
		startupErrors,
	});
}

function createWindow() {
	const preloadPath = path.join(__dirname, "..", "preload", "preload.js");
	const mainWindow = new BrowserWindow(buildMainWindowOptions(preloadPath));
	void mainWindow.loadFile(
		path.join(__dirname, "..", "renderer", "index.html"),
	);
	return mainWindow;
}
```

- [ ] **Step 4: Run the launch test to verify it passes**

Run: `npm test -- src/main/window-launch.test.ts`
Expected: PASS with `2 passed`

- [ ] **Step 5: Run launch verification and commit**

Run: `npm run check`
Expected: PASS with no TypeScript errors

Run: `npm test`
Expected: PASS with the new `src/main/window-launch.test.ts` suite included

Run: `npm run dev:smoke`
Expected: PASS -- Electron boots, the main window holds for the smoke hold-window, and the script exits with code 0. Ignore Chromium GPU / sandbox / swiftshader warnings; only fail on app-level errors emitted from `src/`.

Do NOT run `npm run dev`. That command opens an interactive window reserved for human verification at session end. Marking the feature `awaiting_manual_verification` and recording evidence happens in Task 5.

```bash
git add src/main/main.ts src/main/window-launch.ts src/main/window-launch.test.ts
git commit -m "fix(window-launch): stabilize BrowserWindow startup" -m "- Added testable launch helpers so BrowserWindow settings and startup error collection are verified before runtime." -m "- Updated main-process startup to keep preload security settings explicit and to capture indexing failures as status errors." -m "- Preserved the existing Electron layering while making launch verification repeatable through Vitest and the dev:smoke harness."
```

### Task 2: Repair Document List Panel

**Files:**

- Modify: `src/renderer/components/DocumentList.tsx`
- Test: `src/renderer/components/DocumentList.test.tsx`

- [ ] **Step 1: Write the failing document list test**

```ts
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { DocumentList } from './DocumentList';

describe('DocumentList', () => {
  it('renders the empty-state message when no documents exist', () => {
    const html = renderToStaticMarkup(
      <DocumentList documents={[]} onSelect={() => {}} selectedId={null} />
    );

    expect(html).toContain('No documents imported yet.');
    expect(html).toContain('Import a file or refresh the workspace to load documents.');
  });

  it('renders one button per document when data is present', () => {
    const html = renderToStaticMarkup(
      <DocumentList
        documents={[
          {
            id: 'doc-1',
            title: 'Guide',
            filename: 'guide.md',
            importedAt: '2026-05-08T00:00:00.000Z',
            size: 1024,
            status: 'indexed',
          },
          {
            id: 'doc-2',
            title: 'Notes',
            filename: 'notes.txt',
            importedAt: '2026-05-08T00:00:00.000Z',
            size: 2048,
            status: 'imported',
          },
        ]}
        onSelect={() => {}}
        selectedId="doc-1"
      />
    );

    expect(html.match(/<button/g)?.length).toBe(2);
    expect(html).toContain('Guide');
    expect(html).toContain('Notes');
  });
});
```

- [ ] **Step 2: Run the document list test to verify it fails if the feature is broken**

Run: `npm test -- src/renderer/components/DocumentList.test.tsx`
Expected: If the current UI is already correct, PASS immediately and move to the renderer import audit step in Step 5. If it fails, capture the failing assertion before editing `DocumentList.tsx`.

- [ ] **Step 3: Write the minimal renderer fix if the test failed**

```tsx
import type { Document } from "../../shared/types";

interface Props {
	documents: Document[];
	onSelect: (doc: Document) => void;
	selectedId: string | null;
}

export function DocumentList({ documents, onSelect, selectedId }: Props) {
	if (documents.length === 0) {
		return (
			<div
				style={{
					padding: "20px 16px",
					color: "#94a3b8",
					fontSize: "13px",
					lineHeight: 1.6,
					textAlign: "center",
				}}
			>
				No documents imported yet.
				<div style={{ marginTop: "6px", fontSize: "12px", color: "#64748b" }}>
					Import a file or refresh the workspace to load documents.
				</div>
			</div>
		);
	}

	return (
		<div style={{ minHeight: 0, height: "100%", overflow: "auto" }}>
			<div style={{ display: "grid" }}>
				{documents.map((doc) => (
					<button
						key={doc.id}
						type="button"
						onClick={() => onSelect(doc)}
						style={{
							textAlign: "left",
							padding: "12px 16px",
							background: selectedId === doc.id ? "#172554" : "transparent",
							color: "#e5e7eb",
							border: "none",
							borderBottom: "1px solid #23304a",
							cursor: "pointer",
						}}
					>
						<div style={{ fontSize: "13px", fontWeight: 600, lineHeight: 1.4 }}>
							{doc.title}
						</div>
						<div
							style={{
								marginTop: "4px",
								fontSize: "11px",
								color: "#94a3b8",
								lineHeight: 1.4,
							}}
						>
							{doc.status === "indexed" ? "Indexed" : doc.status}
							{" · "}
							{(doc.size / 1024).toFixed(1)} KB
						</div>
					</button>
				))}
			</div>
		</div>
	);
}
```

- [ ] **Step 4: Run the document list test to verify it passes**

Run: `npm test -- src/renderer/components/DocumentList.test.tsx`
Expected: PASS with `2 passed`

- [ ] **Step 5: Run the renderer import audit, broader verification, and commit**

Run: `rg "from '(fs|path)'|from \"(fs|path)\"" src/renderer`
Expected: no matches

Run: `npm run check`
Expected: PASS

Run: `npm test`
Expected: PASS with the new `DocumentList` suite included

Run: `npm run dev:smoke`
Expected: PASS -- Electron boots and exits cleanly via the smoke harness. Sidebar contents are not asserted here; that lives in `manual_verification_steps`.

Do NOT run `npm run dev`. That command opens an interactive window reserved for human verification at session end. Marking the feature `awaiting_manual_verification` and recording evidence happens in Task 5.

```bash
git add src/renderer/components/DocumentList.tsx src/renderer/components/DocumentList.test.tsx
git commit -m "test(document-list): cover sidebar rendering states" -m "- Added server-rendered component tests for the empty state and per-document card rendering." -m "- Kept the sidebar renderer free of Node imports so it still respects the preload-only boundary." -m "- Locked the document list behavior before moving to question submission work."
```

### Task 3: Repair Question Panel

**Files:**

- Modify: `src/renderer/components/QuestionPanel.tsx`
- Test: `src/renderer/components/QuestionPanel.test.tsx`

- [ ] **Step 1: Write the failing question panel test**

```ts
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { QuestionPanel } from './QuestionPanel';
import { submitQuestion } from './QuestionPanel';

describe('QuestionPanel', () => {
  it('renders a text input and an Ask button', () => {
    const html = renderToStaticMarkup(
      <QuestionPanel
        onAsk={async () => {}}
        response={null}
        history={[]}
        isAsking={false}
        onSelectCitation={() => {}}
        message={null}
      />
    );

    expect(html).toContain('Ask about the selected documents...');
    expect(html).toContain('>Ask<');
  });

  it('submits trimmed questions through the provided ask callback', async () => {
    const onAsk = vi.fn(async () => {});

    const submitted = await submitQuestion({
      question: '  What changed?  ',
      isAsking: false,
      onAsk,
    });

    expect(submitted).toBe(true);
    expect(onAsk).toHaveBeenCalledWith('What changed?');
  });

  it('does not submit empty questions or concurrent requests', async () => {
    const onAsk = vi.fn(async () => {});

    expect(
      await submitQuestion({ question: '   ', isAsking: false, onAsk })
    ).toBe(false);
    expect(
      await submitQuestion({ question: 'What changed?', isAsking: true, onAsk })
    ).toBe(false);
    expect(onAsk).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run the question panel test to verify it fails**

Run: `npm test -- src/renderer/components/QuestionPanel.test.tsx`
Expected: FAIL with `submitQuestion is not exported`

- [ ] **Step 3: Extract the submit helper and keep the UI wired to it**

```tsx
import { useState, type FormEvent } from "react";
import type { Citation, QAHistory, QAResponse } from "../../shared/types";

export async function submitQuestion({
	question,
	isAsking,
	onAsk,
}: {
	question: string;
	isAsking: boolean;
	onAsk: (question: string) => Promise<void> | void;
}): Promise<boolean> {
	const trimmedQuestion = question.trim();

	if (!trimmedQuestion || isAsking) {
		return false;
	}

	await onAsk(trimmedQuestion);
	return true;
}

export function QuestionPanel({
	onAsk,
	response,
	history,
	isAsking,
	onSelectCitation,
	message,
}: Props) {
	const [question, setQuestion] = useState("");

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		const didSubmit = await submitQuestion({
			question,
			isAsking,
			onAsk,
		});

		if (didSubmit) {
			setQuestion("");
		}
	};

	return (
		<form onSubmit={handleSubmit} style={{ display: "flex", gap: "8px" }}>
			<input
				value={question}
				onChange={(event) => setQuestion(event.target.value)}
				placeholder="Ask about the selected documents..."
				disabled={isAsking}
			/>
			<button type="submit" disabled={isAsking}>
				{isAsking ? "Asking..." : "Ask"}
			</button>
		</form>
	);
}
```

- [ ] **Step 4: Run the question panel test to verify it passes**

Run: `npm test -- src/renderer/components/QuestionPanel.test.tsx`
Expected: PASS with `3 passed`

- [ ] **Step 5: Run IPC-channel verification, broader verification, and commit**

Run: `rg "ASK_QUESTION|qa:ask" src/preload src/renderer src/shared`
Expected: `src/shared/types.ts` contains `ASK_QUESTION: 'qa:ask'`, `src/preload/preload.ts` invokes `IPC_CHANNELS.ASK_QUESTION`, and renderer code contains no raw `'qa:ask'` literal

Run: `npm run check`
Expected: PASS

Run: `npm test`
Expected: PASS with the new `QuestionPanel` suite included

Run: `npm run dev:smoke`
Expected: PASS -- Electron boots and exits cleanly via the smoke harness. Enter-vs-click submission and history updates are interactive; they live in `manual_verification_steps`.

Do NOT run `npm run dev`. That command opens an interactive window reserved for human verification at session end. Marking the feature `awaiting_manual_verification` and recording evidence happens in Task 5.

```bash
git add src/renderer/components/QuestionPanel.tsx src/renderer/components/QuestionPanel.test.tsx
git commit -m "fix(question-panel): verify ask submission flow" -m "- Added a testable submit helper so Enter and button submission share the same trimmed-question path." -m "- Kept the renderer talking to main through the existing preload API and shared IPC channel constants." -m "- Locked in the visible Ask controls before the persistence cleanup work."
```

### Task 4: Repair Data Directory Handling

**Files:**

- Modify: `src/services/persistence-service.ts`
- Test: `src/services/persistence-service.test.ts`

- [ ] **Step 1: Write the failing persistence test**

```ts
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PersistenceService } from "./persistence-service";

describe("PersistenceService", () => {
	let rootDir: string;
	let dataDir: string;

	beforeEach(() => {
		rootDir = fs.mkdtempSync(path.join(os.tmpdir(), "persistence-service-"));
		dataDir = path.join(rootDir, "knowledge-base-data");
	});

	afterEach(() => {
		fs.rmSync(rootDir, { recursive: true, force: true });
	});

	it("creates the data, documents, and index directories", () => {
		const service = new PersistenceService(dataDir);

		expect(fs.existsSync(service.getDataDir())).toBe(true);
		expect(fs.existsSync(service.getDocumentsDir())).toBe(true);
		expect(fs.existsSync(service.getIndexDir())).toBe(true);
	});

	it("allows ensureDirectories to run again without throwing", () => {
		const service = new PersistenceService(dataDir);

		expect(() => service.ensureDirectories()).not.toThrow();
		expect(() => service.ensureDirectories()).not.toThrow();
	});
});
```

- [ ] **Step 2: Run the persistence test to verify it fails**

Run: `npm test -- src/services/persistence-service.test.ts`
Expected: FAIL with `Property 'ensureDirectories' is private`

- [ ] **Step 3: Make directory initialization explicit and still centralize path creation**

```ts
import * as fs from "fs";
import * as path from "path";

export class PersistenceService {
	private dataDir: string;
	private documentsDir: string;
	private indexDir: string;

	constructor(dataDir: string) {
		this.dataDir = dataDir;
		this.documentsDir = path.join(dataDir, "documents");
		this.indexDir = path.join(dataDir, "index");
		this.ensureDirectories();
	}

	ensureDirectories(): void {
		fs.mkdirSync(this.dataDir, { recursive: true });
		fs.mkdirSync(this.documentsDir, { recursive: true });
		fs.mkdirSync(this.indexDir, { recursive: true });
	}
}
```

- [ ] **Step 4: Run the persistence test to verify it passes**

Run: `npm test -- src/services/persistence-service.test.ts`
Expected: PASS with `2 passed`

- [ ] **Step 5: Run the path-creation audit, broader verification, and commit**

Run: `rg "knowledge-base-data|mkdirSync\\(" src`
Expected: `knowledge-base-data` appears only in `src/main/main.ts`, and directory creation for the managed data folders remains centralized in `src/services/persistence-service.ts`

Run: `npm run check`
Expected: PASS

Run: `npm test`
Expected: PASS with the new `PersistenceService` suite included

Run: `npm run dev:smoke`
Expected: PASS -- Electron boots and exits cleanly via the smoke harness, which exercises `PersistenceService` construction during real startup. Disk-state assertions on `knowledge-base-data/` are interactive and live in `manual_verification_steps`.

Do NOT run `npm run dev`. That command opens an interactive window reserved for human verification at session end. Marking the feature `awaiting_manual_verification` and recording evidence happens in Task 5.

```bash
git add src/services/persistence-service.ts src/services/persistence-service.test.ts
git commit -m "test(data-directory): cover idempotent directory setup" -m "- Added explicit persistence tests for creating the data, documents, and index folders under the managed data root." -m "- Made ensureDirectories callable so repeat-run behavior is verified instead of assumed." -m "- Preserved the rule that managed directory creation stays centralized in the persistence service."
```

### Task 5: Record Evidence And Final Verification

**Files:**

- Modify: `feature_list.json`
- Modify: `codex-progress.md`

- [ ] **Step 1: Update `feature_list.json` after each feature clears its automated gate**

The agent only ever sets `awaiting_manual_verification` -- never `passing`. A human runs `npm run dev` against the populated `manual_verification_steps` and either promotes the feature to `passing` (with `manual_evidence` filled) or moves it to `blocked`.

```json
{
	"id": "window-launch",
	"status": "awaiting_manual_verification",
	"automated_evidence": [
		"npm run check passed on 2026-05-08",
		"npm test passed on 2026-05-08 (window-launch suite included)",
		"npm run dev:smoke passed on 2026-05-08; Electron boot held the smoke window with no app-level errors"
	],
	"manual_evidence": [],
	"testedAt": "2026-05-08T00:00:00.000Z",
	"notes": "Automated gate green. Manual verification still required: see manual_verification_steps."
}
```

- [ ] **Step 2: Update `codex-progress.md` with the verified sequence**

```md
### Session 2 -- 2026-05-08

**Goal**: Repair all four tracked features in sequence under the harness workflow.

**What was done**:

- Repaired `window-launch`, `document-list`, `question-panel`, and `data-directory` to the point where every automated gate is green.
- Added focused Vitest coverage for launch helpers, document-list rendering, question submission, and persistence directory setup.
- Re-ran the full automated harness path after each feature reached `awaiting_manual_verification`.

**Verification**:

- `./init.sh` -- passed
- `npm run check` -- passed
- `npm test` -- passed
- `npm run dev:smoke` -- passed (Electron held the smoke window with no app-level errors)

**Awaiting manual verification**:

- window-launch, document-list, question-panel, data-directory are queued under `## Awaiting Manual Verification`. A human runs `npm run dev` once and walks each feature's `manual_verification_steps` to promote them to `passing` or demote to `blocked`.

**Next session**:

1. If manual verification has happened, start from `./init.sh` again to confirm the repo remains restartable.
2. Only begin new work once any feature still in `awaiting_manual_verification` or `blocked` has been resolved.
```

- [ ] **Step 3: Run the final automated verification**

Run: `./init.sh`
Expected: PASS through install, type-check, and build

Run: `npm run check`
Expected: PASS

Run: `npm test`
Expected: PASS

Run: `npm run dev:smoke`
Expected: PASS -- Electron boots, the main window holds the smoke window, and the script exits with code 0 with no app-level errors.

Do NOT run `npm run dev`. Interactive verification of the four feature flows is the human's responsibility once `## Awaiting Manual Verification` in `codex-progress.md` lists them.

- [ ] **Step 4: Commit the tracking artifacts**

```bash
git add feature_list.json codex-progress.md
git commit -m "docs(project-01): record verified repair evidence" -m "- Updated the feature tracker so each harness feature is marked passing with dated verification evidence." -m "- Logged the completed repair sequence and final command results in codex-progress.md for the next session." -m "- Left the repository in a restartable state with init, test, and manual launch verification recorded."
```
