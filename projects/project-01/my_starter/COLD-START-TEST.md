# Cold Start Test

---

[toc]

---

## Prompt

```
1. What is this system? How is it organized? How do I run it? How do I verify it? What's the current progress?
2. Add above Q&A to a new COLD-START-TEST.md
```

**Answered Model:** `gpt-5.4 medium`

---

## Q: What is this system?

This is a local Electron desktop app called `knowledge-base`: an offline
personal knowledge base that imports text documents, indexes them
deterministically, and answers questions with cited passages. The declared
scope is Markdown and plain text only, with no external LLM or API
dependency. See [package.json](./package.json) and the design spec
[2026-05-07-electron-document-qa-design.md](./docs/superpowers/specs/2026-05-07-electron-document-qa-design.md).

## Q: How is it organized?

The architecture is split cleanly:

- Electron main process initializes persistence, document import, indexing,
  and Q&A services, scans `data/sample-documents`, then registers IPC
  handlers. See [src/main/main.ts](./src/main/main.ts).
- Preload exposes a typed `window.knowledgeBase` bridge for documents,
  indexing, Q&A, and app status. See
  [src/preload/preload.ts](./src/preload/preload.ts).
- Renderer is a three-pane React workspace: document list, document reader,
  and question panel. See [src/renderer/App.tsx](./src/renderer/App.tsx).
- Services under `src/services/` hold the real logic:
  - `document-service.ts`: import, scan, dedupe, refresh changed source files
  - `indexing-service.ts`: paragraph chunking and persisted index state
  - `qa-service.ts`: deterministic token-overlap retrieval and citation
    assembly
  - `persistence-service.ts`: filesystem reads/writes

## Q: How do I run it?

From this directory:

```bash
npm install
npm run dev
```

`npm run dev` is defined in [package.json](./package.json) and runs
[scripts/dev.js](./scripts/dev.js), which:

1. builds main/preload with TypeScript
2. builds the renderer with Vite
3. launches Electron

One important detail: this `dev` flow is not a live Vite dev server. It is a
build-then-launch script.

On startup, the app scans `data/sample-documents` automatically. Manual
import is also available from the left pane. App data is stored under
Electron `userData` in a `knowledge-base-data` folder; see
[src/main/main.ts](./src/main/main.ts).

## Q: How do I verify it?

The repo's verification commands are:

```bash
npm run check
npm test
npm run build
```

They are defined in [package.json](./package.json).

These were run in the current workspace on May 8, 2026:

- `npm run check`: passed
- `npm test`: passed, 4 test files and 17 tests total
- `npm run build`: passed

Coverage is mostly service-level plus one renderer snapshot-loading test:
[document-service.test.ts](./src/services/document-service.test.ts),
[indexing-service.test.ts](./src/services/indexing-service.test.ts),
[qa-service.test.ts](./src/services/qa-service.test.ts), and
[App.test.ts](./src/renderer/App.test.ts).

The actual Electron window was not interactively verified here.

## Q: What's the current progress?

Project 01 itself looks complete. The session log in
[codex-progress.md](./codex-progress.md) says all planned tasks were finished
on May 7, 2026, including startup scanning, deterministic indexing,
grounded Q&A, and the three-pane UI, and the current code matches that.

Git history also shows Project 01 was already merged to `main`:

- `614f135` merged `feat/harness-project-01` into `main`
- the current checkout is `feat/harness-project-02`, so this Project 01
  folder is being viewed from within broader ongoing work

One caveat: `git status` previously showed unrelated untracked files outside
this project directory in the larger repo. No uncommitted changes inside
`my_starter` were inspected as part of this note beyond creating this file.
