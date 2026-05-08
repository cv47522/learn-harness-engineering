# COLD-START_TEST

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

## What is this system?

This is a local Electron knowledge-base app. It shows a document list
on the left, document/detail content in the middle, and a Q&A panel on
the right. Data is stored locally under
`app.getPath('userData')/knowledge-base-data/`, not in a database.

This workspace also includes a harness that records feature status,
verification evidence, and session continuity in repo files rather than
relying on chat memory.

Key harness files:

- `AGENTS.md`
- `docs/ARCHITECTURE.md`
- `feature_list.json`
- `codex-progress.md`
- `init.sh`

## How is it organized?

The app is split into four strict layers:

### Main process

`src/main/`

- Creates the `BrowserWindow`
- Initializes services
- Registers IPC handlers
- Owns filesystem access through services

### Preload

`src/preload/`

- Exposes the typed `window.knowledgeBase` bridge
- Connects renderer calls to Electron IPC

### Renderer

`src/renderer/`

- React UI
- Shows the document list, detail pane, and Q&A panel
- Talks to the main process only through `window.knowledgeBase`

### Services

`src/services/`

- Business logic for documents, indexing, persistence, and Q&A
- Runs in the main process
- Stays unit-testable through injected dependencies

Shared cross-process types and IPC channel constants live in
`src/shared/types.ts`.

## How do I run it?

From the repo root:

```bash
./init.sh
npm run dev
```

`./init.sh` performs:

```bash
npm install
npm run check
npm run build
```

Available scripts from `package.json`:

- `npm run dev`
- `npm run dev:smoke`
- `npm run build`
- `npm run check`
- `npm test`

## How do I verify it?

Required automated verification from `AGENTS.md`:

```bash
./init.sh
npm run check
npm test
npm run dev:smoke
```

Also run any feature-specific checks listed in `feature_list.json`,
such as `rg` audits for forbidden imports or raw IPC literals.

Manual verification is separate and requires:

```bash
npm run dev
```

Then walk the `manual_verification_steps` for the relevant feature in
`feature_list.json`.

## What's the current progress?

Current feature state from `feature_list.json`:

- `window-launch`: `passing`
- `document-list`: `blocked`
- `question-panel`: `blocked`
- `data-directory`: `blocked`

So 1 of 4 Project 01 features is fully passing.

Current recorded blockers:

- `document-list`: the empty state worked, but after importing sample
  documents the sidebar did not render one card per document.
- `question-panel`: the UI showed the input and Ask button, but asking
  failed with `Cannot read properties of undefined (reading 'qa')`.
- `data-directory`: manual verification was not completed because the
  verifier did not know where `app.getPath('userData')` resolved on the
  host machine.

Latest next step from `codex-progress.md`:

- Investigate the manual `document-list` failure first, because it is
  the highest-priority feature that is not yet passing.
