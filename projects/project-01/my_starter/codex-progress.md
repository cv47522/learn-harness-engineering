# codex-progress.md -- Session Log

## Project 01: Baseline vs Minimal Harness

### Session 1 -- 2026-05-07

**Duration**: 40 mins+ `gpt-5.5 medium` + 42 mins+ `gpt-5.4-mini medium`
**Model**: `gpt-5.5 medium` (Hit limit after 40+mins since subagents also use `gpt-5.5 medium`), later switched to `gpt-5.4-mini medium`

**Goal**:

Implement the Electron document Q&A app end to end: local document import,
deterministic indexing, grounded Q&A, a three-pane workspace, and final
verification.

**What was done**:

✔ Task 1: Scaffold the Electron app
✔ Task 2: Add document scanning and import tests
✔ Task 3: Make indexing deterministic and testable
✔ Task 4: Replace mock Q&A with deterministic retrieval
✔ Task 5: Wire startup scan, content IPC, and renderer types
✔ Task 6: Build the three-pane workspace
✔ Task 7: Verify the complete app

The session also produced several follow-up fixes after the main feature
work landed:

- Refreshed startup documents by content hash and source changes so
  sample-document rescans update existing imports correctly.

- Separated imported document storage from source metadata so local copies
  and source-backed startup documents do not conflict.

- Rejected unknown document ids during indexing to avoid false-success
  status updates.

- Added a refresh request guard so stale workspace snapshots cannot
  overwrite newer UI state.

- Updated document chunk hydration so same-document reindexing refreshes
  the reader correctly.

- Wired the import button to a real file picker and IPC import call.

- Surfaced Q&A failures in the question panel instead of swallowing them
  in the console.

Verification completed successfully:

- `npm run check`
- `npm test`
- `npm run build`

Key branch commits at the end of the session:

- `6c67dee` `feat(ui): add three-pane document q&a workspace`
- `6b4e5a1` `fix(ui): guard workspace refresh and chunk hydration`
- `a21d625` `fix(ui): wire import dialog and surface qa errors`

**Decisions**:

- Kept the app local and deterministic first, using extraction from the
  indexed text chunks instead of an external LLM API.

- Limited document support to Markdown and plain text for the first
  version to keep parsing reliable and testable.

- Used a three-pane workspace so document browsing, reading, and grounded
  Q&A stay visible at the same time.

**Issues**:

- The workspace started with unrelated dirty files already present in the
  repository root, so commits had to be kept narrowly scoped to the app
  files.

- The initial renderer pass left the import button as a stub and swallowed
  Q&A failures, both of which were fixed before completion.

**Next session**:

Decide whether to publish `feat/harness-project-01`, or do one more cleanup
pass for the unrelated repository-root changes that were already present in
the worktree.
