# Project 01 All-Features Repair Design

## Goal

Repair the existing Electron knowledge-base app so all four tracked
features in `feature_list.json` reach passing status under the harness
workflow:

- `window-launch`
- `document-list`
- `question-panel`
- `data-directory`

The work must preserve the four-layer architecture, avoid rewrites,
and treat the current codebase as a repair target rather than a green
field implementation.

## Scope

Included:

- Runtime and code-path repairs needed for all four tracked features
- Tests added or adjusted to lock in repaired behavior
- Verification evidence updates in `feature_list.json`
- Session log updates in `codex-progress.md`

Excluded:

- New features outside the four tracked items
- Large architectural refactors unrelated to a failing feature
- Replacing the current app structure with a new design

## Existing Context

The repository already satisfies the baseline static checks:

- `./init.sh` passes
- TypeScript compiles cleanly
- Production build succeeds

That means the remaining work is expected to be feature behavior,
runtime behavior, or missing verification evidence rather than a
broken install or build.

The repo harness imposes two constraints that shape the design:

1. Work one feature at a time.
2. Do not mark a feature done until all required verification passes
   and evidence is recorded.

## Chosen Approach

Repair features sequentially instead of batching all code changes.

For each feature:

1. Confirm the current failure or missing evidence.
2. Add or adjust a focused failing test when the behavior is
   unit-testable.
3. Implement the smallest production change needed.
4. Re-run targeted tests until green.
5. Run required repo verification before marking the feature
   `passing`.
6. Update durable artifacts before moving to the next feature.

This approach matches `AGENTS.md`, keeps regressions attributable, and
avoids mixing unrelated fixes.

## Feature Order

The repair sequence is:

1. `window-launch`
2. `document-list`
3. `question-panel`
4. `data-directory`

Rationale:

- `window-launch` is the top-priority feature in `feature_list.json`
  and is a runtime prerequisite for meaningful manual verification of
  the renderer features.
- `document-list` and `question-panel` depend on a correctly launched
  app shell and the preload bridge.
- `data-directory` underpins persistence and startup behavior, but its
  code can still be repaired last unless it blocks the active feature.

If work on a later feature exposes a blocker in an earlier layer, that
blocker is fixed immediately and treated as part of the active
feature's repair only when it is directly required to complete the
current verification step.

## Architecture Constraints

All repairs must continue to follow `docs/ARCHITECTURE.md`:

- `src/main/` owns Electron lifecycle and IPC handler registration.
- `src/preload/` is the only renderer bridge.
- `src/renderer/` uses `window.knowledgeBase` and does not import Node
  modules.
- `src/services/` contains business logic and filesystem operations.

Additional hard rules:

- IPC channel names come from `src/shared/types.ts`.
- Directory creation remains centralized in
  `PersistenceService.ensureDirectories()`.
- No repair should bypass preload to make renderer code "simpler."

## Repair Strategy By Feature

### Window Launch

- Verify BrowserWindow dimensions, preload wiring, and required
  security settings.
- Treat startup side effects as non-fatal unless the app cannot
  initialize at all.
- Ensure launch can be manually observed through `npm run dev` without
  console errors.

### Document List

- Verify empty-state rendering and populated rendering in the sidebar.
- Confirm document-list renderer code remains free of `fs` or `path`
  imports.
- Repair data flow through the bridge or service layer only as needed
  to support the expected UI behavior.

### Question Panel

- Verify the renderer exposes an input plus Ask button.
- Verify Enter and button submission both call
  `window.knowledgeBase.qa.ask`.
- Confirm channel usage flows through `IPC_CHANNELS` rather than local
  string literals.

### Data Directory

- Verify `ensureDirectories()` creates the top-level data directory
  plus `documents/` and `index/`.
- Verify repeat runs are idempotent.
- Confirm no other code path creates these directories directly.

## Testing Strategy

Use TDD for each repairable behavior:

1. Write a failing test first.
2. Verify the failure is for the expected reason.
3. Implement the minimum fix.
4. Re-run the targeted test.
5. Run the broader test suite.

Some runtime checks, especially `npm run dev`, require manual
observation instead of unit tests. Those checks still count as
mandatory verification, but they do not replace the failing-test-first
rule for code that can be covered by tests.

## Verification Plan

Before marking any individual feature `passing`, collect evidence from:

- `npm run check`
- `npm test`
- `npm run dev`

At feature boundaries, also keep `./init.sh` green so the repository
remains restartable from a fresh session.

Each feature entry in `feature_list.json` should be updated with:

- `status: "passing"`
- command evidence
- test timestamp
- concise notes if needed

`codex-progress.md` should record:

- what changed
- which commands ran
- what passed
- what feature is next
- any unresolved blocker

## Error Handling And Boundaries

Repairs should prefer narrow fixes over broad cleanups.

- If a feature fails because of a local bug, fix that code path only.
- If a feature exposes a shared defect that blocks progress, fix the
  shared defect but avoid opportunistic refactors.
- If manual runtime verification fails in a way not covered by the
  active feature, stop and repair the blocker before proceeding.

This keeps the sequence disciplined while still allowing pragmatic
unblocking when the app cannot be verified otherwise.

## Risks

- A build-clean repository may still fail at runtime in Electron, so
  `npm run dev` is likely to be the main source of new defects.
- Some features may share root causes across main, preload, and
  renderer layers, which increases the risk of accidental scope creep.
- Existing tracking artifacts may lag actual code behavior, so status
  updates must be evidence-driven rather than assumption-driven.

## Definition Of Success

This repair effort is complete only when:

- all four features are implemented or repaired to expected behavior
- `feature_list.json` marks each feature `passing` with evidence
- `codex-progress.md` reflects the verified final state
- `./init.sh`, `npm run check`, and `npm test` pass
- `npm run dev` launches the app and each feature flow shows no
  console errors during verification
