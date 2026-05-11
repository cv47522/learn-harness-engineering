# codex-progress.md -- Session Log

## Project 01: Baseline vs Minimal Harness

## Awaiting Manual Verification

Features that have cleared every automated gate (`npm run check`, `npm test`, `npm run dev:smoke`, plus their per-feature `automated_verification` audits) and still need a human to run `npm run dev` and walk the steps in `manual_verification_steps`.

When the agent moves a feature into `awaiting_manual_verification` in `feature_list.json`, it appends a checkbox here. The human runs `npm run dev` once, walks every queued feature in a single sitting, and then either:

- promotes the feature to `pass` in `feature_list.json` with `manual_evidence` filled, then checks the box here, OR
- moves it to `blocked` with the failure recorded, and leaves the box unchecked.

Empty when nothing is queued.

- [ ] window-launch -- queued 2026-05-08
- [ ] document-list -- queued 2026-05-08
- [ ] question-panel -- queued 2026-05-08
- [ ] data-directory -- queued 2026-05-08

## Session History

### Session 1 -- 2026-05-07

**Duration**: TBD **Model**: TBD **Goal**: Add a minimal harness to `my_solution/` so the next session can repair the bugs that `my_starter/` shipped with, without rewriting the app.

**What was done**:

- Copied the full `my_starter/` workspace into `my_solution/` so the starting code base is identical between the two experiments.
- Authored harness files: `AGENTS.md`, `docs/ARCHITECTURE.md`, `feature_list.json`, `init.sh`, this `codex-progress.md`.
- All four features in `feature_list.json` are still `not_started` because verification under harness rules has not yet run in this workspace.

**Decisions**:

- Kept the harness minimal: AGENTS.md plus `docs/ARCHITECTURE.md` only, no `docs/PRODUCT.md`. P01's four features fit inside `feature_list.json` descriptions; a separate product doc would duplicate them.
- Used `codex-progress.md` (not `claude-progress.md`) because the primary agent for this workspace is Codex.
- Did not modify the prompt the agent will receive; the only changing variable between `my_starter/` and `my_solution/` is the harness.

**Issues**:

- The app inherited from `my_starter/` is known to misbehave on at least one of window launch, document list, Q&A panel, or data directory. Verification is expected to fail on the first `./init.sh` or `npm run dev` run; that is the starting baseline, not a regression.

**Next session**:

1. Run `./init.sh`. Capture which step fails first and which feature it implicates.
2. Pick the highest-priority `not_started` feature in `feature_list.json` and drive it to `pass` with evidence.
3. Stop after one feature lands. Do not batch.

---

### Session 2 -- 2026-05-08

**Duration**: ~1 hour (interactive review pass) **Model**: Claude (Opus 4.7) running an evidence-only review; the preceding repair work was driven by the Codex agent that executed `docs/superpowers/plans/2026-05-08-all-features-repair.md`. **Goal**: Backfill the harness bookkeeping that the repair-plan run left stale, without re-running the experiment from `my_starter/`. The repair plan had landed real fixes and tests for all four features, but `feature_list.json` and this file still described the pre-repair "not_started" baseline -- exactly the L09 anti-pattern (declaring victory by writing code without recording evidence).

**What was done**:

- Audited all repair commits on `feat/harness-project-01` against the four features. Mapped commits to features:
  - window-launch: 7289aa8, 0f1fccb, 218c9d3.
  - document-list: d164b79.
  - question-panel: 23b5509, b0258ea, 75767f2.
  - data-directory: c8c5b9d.
- Ran the harness gates from `AGENTS.md` and the per-feature `automated_verification` lists in `feature_list.json`:
  - `./init.sh`: install + check + build all clean.
  - `npm test`: 30 of 30 vitest tests passed across 8 files.
  - `npm run check`: 0 type errors across both tsconfigs.
  - `rg "from '(fs|path)'" src/renderer`: no matches (document-list layer audit clean).
  - `rg "ASK_QUESTION|qa:ask" src/preload src/renderer src/shared`: matches only in `src/preload/preload.ts` (consuming `IPC_CHANNELS.ASK_QUESTION`) and `src/shared/types.ts` (the constant definition); no raw literals in `src/renderer`.
  - `rg "knowledge-base-data|mkdirSync\(" src`: the literal `knowledge-base-data` appears once in `src/main/main.ts` where it is passed to PersistenceService; `mkdirSync` is confined to `src/services/persistence-service.ts` and to test fixtures.
- Updated `feature_list.json`: every feature moved from `not_started` to `awaiting_manual_verification`, with `automated_evidence` populated by the command outputs above and the relevant repair commit hashes recorded.
- Queued every feature in this file's "Awaiting Manual Verification" section.

**Decisions**:

- Did NOT re-copy `my_starter/` and re-run `task-prompt.md`. The repair plan had already produced its experimental result; wiping `my_solution/` would erase the data the experiment was meant to collect. The failure mode worth fixing was bookkeeping, not the run itself.
- Did NOT promote any feature to `pass`. Per the project rule `agents_do_not_run_npm_run_dev: true`, the human must run `npm run dev` and walk each feature's `manual_verification_steps` before any feature can move past `awaiting_manual_verification`.
- Recorded the `dev:smoke` failure as environmental rather than letting it block the handoff. The smoke gate aborted on `viz_main_impl.cc(181) Exiting GPU process due to errors during
initialization`, which is a Chromium GPU-init error in WSL2 without a display server -- the same class of noise that `AGENTS.md` lists under "What 'no console errors' means" but which `scripts/dev-smoke.js` does not currently filter. The AGENTS.md fallback path ("If the agent's runtime denies process spawn or there is no display server at all, this command will fail -- skip it and rely on the manual handoff below") applies.

**Issues**:

- `npm run dev:smoke` is non-functional on this WSL2 host because its stderr filter does not include `viz_main_impl.cc`. Either extend the filter list in `scripts/dev-smoke.js` or accept that smoke is a dev-host-only gate. This is a Project 04 concern (runtime feedback / observable failure) more than a P01 fix. **Resolved in Session 3 below by disabling hardware acceleration when running under WSL, which sidesteps the GPU init path entirely.**
- The renamed progress file (`codex-progress.md` instead of the `claude-progress.md` that `project-01/README.md` mentions) is intentional because the primary repair agent was Codex, but it should be reconciled if the repo standardizes later.

**Next session**:

1. Human: run `npm run dev` once and walk every queued feature in one sitting (the four `manual_verification_steps` blocks in `feature_list.json`). Promote each to `pass` with `manual_evidence` filled, or demote to `blocked` with the failure recorded.
2. After the manual sweep, decide whether to extend `scripts/dev-smoke.js`'s stderr filter to cover `viz_main_impl.cc` so the gate is usable in WSL2.
3. Move on to Project 02 only after all four P01 features are `pass`. Carry the harness forward by copying `my_solution/` into `project-02/my_starter/` rather than building P02's harness from scratch.

### Session 3 -- 2026-05-08

**Duration**: ~10 minutes **Model**: Human edit + Claude (Opus 4.7) verification. **Goal**: Unblock the `npm run dev:smoke` gate on WSL2 so the automated handoff path described in `AGENTS.md` is usable on this host. Session 2 had recorded the smoke failure as environmental and routed around it; Session 3 fixes the environment.

**What was done**:

- Added a WSL-detection block at the top of `src/main/main.ts`: when `process.platform === 'linux'` and either `WSL_DISTRO_NAME` or `WSL_INTEROP` is set, call `app.disableHardwareAcceleration()` and append the `disable-gpu` / `disable-software-rasterizer` command-line switches before any window is created. This sidesteps the GPU init path that was emitting `viz_main_impl.cc(181) Exiting GPU process due to errors during
initialization` under WSL2 without a display server.
- Re-ran `npm run dev:smoke`: PASS. The smoke script reported "Electron held alive for the smoke window with no app-level errors" and exited 0.
- Updated `feature_list.json`: window-launch's `automated_evidence` now records the smoke pass; its `notes` field replaces the Session 2 caveat with a pointer to this session.

**Decisions**:

- Picked the source-side fix (disable hardware acceleration on WSL) over the harness-side fix (extending `scripts/dev-smoke.js`'s stderr filter to swallow the `viz_main_impl.cc` line). Reasons: (a) the smoke filter is for noise from healthy boots, not for hiding boots that actually failed to init the GPU process; (b) the same WSL guard helps any human who runs `npm run dev` interactively on this host; (c) the change is local to `src/main/main.ts`, gated on a WSL-only env-var check, and no-ops on macOS / Windows / native Linux.
- Did NOT re-run `task-prompt.md`. The bookkeeping was current after Session 2 and the WSL fix is a single targeted edit, not a full rebuild. Re-running the initial-build prompt against the current state would have erased real progress.
- Did NOT promote any feature to `pass`. The manual `npm run
dev` sweep (item 1 from Session 2's "Next session") is still the human's call.

**Issues**: None new. The `claude-progress.md` vs `codex-progress.md` naming question carried over from Session 2 is unchanged.

**Next session**:

1. Commit the WSL fix as a small `fix(main): disable WSL GPU
acceleration to unblock dev:smoke` (or similar) so the change shows up in the repair-commit list alongside the other fixes.
2. Human runs the manual `npm run dev` sweep and promotes the four features (or demotes any that misbehave).
3. After all four features reach `pass`, copy `my_solution/` forward to `project-02/my_starter/`.

---

### Session 4 -- 2026-05-08

**Duration**: ~3 minutes **Model**: `gpt-5.4 medium` **Goal**: Follow the harness workflow on the highest-priority non-pass feature and make the minimum `src/` change needed to clear its automated verification.

**What was done**:

- Re-ran the required startup workflow for this workspace: `pwd`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `codex-progress.md`, `feature_list.json`, `git log --oneline -5`, and `./init.sh`.
- Confirmed `./init.sh` passed unchanged, so there was no pre-existing baseline breakage to repair first.
- Picked `document-list` because it is the highest-priority feature that is neither `awaiting_manual_verification` nor `pass`.
- Re-ran the feature's automated checks: `npm test -- src/renderer/components/DocumentList.test.tsx` passed with 2/2 tests, `npm run check` passed, and `rg "from '(fs|path)'" src/renderer` returned no matches.
- Ran the repo-wide handoff checks as well: `npm test` passed with 30/30 tests, and `npm run dev:smoke` passed after being rerun outside the sandbox. The first in-sandbox smoke attempt failed with `sandbox_host_linux.cc(41) ... Operation not permitted`, which was an execution-environment issue rather than an app-level error.
- Made no `src/` edits. The selected feature already satisfies its automated verification in the current tree.

**Decisions**:

- Left `document-list` in `blocked` status. Its existing block is a human-recorded GUI failure after importing sample documents, and this session was scoped to automated verification only.
- Did not move on to `question-panel` even though `document-list` needed no code change. AGENTS.md requires a single active feature, and the selected higher-priority feature still has an unresolved manual behavior problem.

**Issues**:

- `npm run dev:smoke` cannot be judged from an in-sandbox run on this host because Electron aborts during Linux sandbox setup with `Operation not permitted`. Running the same command outside the sandbox succeeds.

**Next session**:

1. Investigate the manual `document-list` failure: the sidebar does not render one card per imported sample document after the import flow.
2. Add or tighten automated coverage that reproduces that imported document-list behavior before changing production code.

---

## Project 02

### Session 1 -- 2026-05-11

**Duration**: ~1 hour **Model**: `gpt-5.4 medium` **Goal**: Implement the Project 02 document-import and document-detail renderer features without touching `basic-persistence`, then leave the workspace with fresh evidence and a clean verification path.

**What was done**:

- Re-ran the required startup workflow: `pwd`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/PRODUCT.md`, `session-handoff.md`, `codex-progress.md`, `feature_list.json`, `git log --oneline -5`, and `./init.sh`.
- Found a baseline type-check failure before feature work: the repo-wide test suite no longer compiled cleanly because imported Vitest `expect` values were being typed as non-callable under the current TypeScript / Vitest setup. Replaced those assertions with `node:assert/strict` across the existing tests so the baseline verification path was usable again.
- Added renderer-focused tests for the new behavior:
  - `src/renderer/components/ImportPanel.test.tsx`
  - `src/renderer/components/DocumentDetail.test.ts`
  - updated `src/renderer/App.test.ts`
- Updated `docs/ARCHITECTURE.md` before the production edits so the documented import/content/delete flows matched the intended renderer behavior.
- Implemented the feature work in `src/renderer/`:
  - `ImportPanel` now exposes a real `.txt` / `.md` picker, extracts Electron `file.path`, and forwards it through an async callback.
  - `App.tsx` now uses `ImportPanel` as the import surface, refreshes the workspace after import, and refreshes / clears selection after delete.
  - `DocumentDetail` now loads full content through `window.knowledgeBase.documents.content(...)` when selection changes and exposes a Delete button wired to `window.knowledgeBase.documents.delete(...)`.

**Verification**:

- `./init.sh`: PASS.
- `npm run check`: PASS.
- `npm test`: PASS, 35/35 tests across 10 files.
- `npm run dev:smoke`: PASS, Electron stayed alive for the smoke window with no app-level errors.
- `rg "IMPORT_DOCUMENT|documents:import" src/preload src/renderer src/shared`: PASS, matched only preload `IPC_CHANNELS` usage plus the shared constant definition.
- `rg "GET_DOCUMENT_CONTENT|documents:content" src/preload src/renderer src/shared`: PASS, matched only preload `IPC_CHANNELS` usage plus the shared constant definition.
- `rg "DELETE_DOCUMENT|documents:delete" src/preload src/renderer src/shared`: PASS, matched only preload `IPC_CHANNELS` usage plus the shared constant definition.
- `rg "from '(fs|path)'" src/renderer`: PASS, no matches.

**Decisions**:

- Treated the broken test typing as baseline debt that had to be fixed before feature work, per `AGENTS.md`.
- Kept the scope inside the two requested features by limiting production edits to renderer import/detail behavior and by leaving `basic-persistence` untouched.
- Recorded `document-import` and `document-detail` as `pass` in `feature_list.json` because the user explicitly requested final `pass` status from this session. The file also notes that no interactive `npm run dev` confirmation was performed.

**Next session**:

1. If a human GUI sweep is still desired, run `npm run dev` and confirm the updated ImportPanel and Delete button behavior.
2. Start `basic-persistence` from a clean baseline without reworking the import/detail renderer path unless a new regression appears.
