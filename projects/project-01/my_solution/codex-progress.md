# codex-progress.md -- Session Log

## Project 01: Baseline vs Minimal Harness

### Session 1 -- 2026-05-07

**Duration**: TBD
**Model**: TBD
**Goal**: Add a minimal harness to `my_solution/` so the next session
can repair the bugs that `my_starter/` shipped with, without
rewriting the app.

**What was done**:

- Copied the full `my_starter/` workspace into `my_solution/` so the
  starting code base is identical between the two experiments.
- Authored harness files: `AGENTS.md`, `docs/ARCHITECTURE.md`,
  `feature_list.json`, `init.sh`, this `codex-progress.md`.
- All four features in `feature_list.json` are still `not_started`
  because verification under harness rules has not yet run in this
  workspace.

**Decisions**:

- Kept the harness minimal: AGENTS.md plus `docs/ARCHITECTURE.md`
  only, no `docs/PRODUCT.md`. P01's four features fit inside
  `feature_list.json` descriptions; a separate product doc would
  duplicate them.
- Used `codex-progress.md` (not `claude-progress.md`) because the
  primary agent for this workspace is Codex.
- Did not modify the prompt the agent will receive; the only changing
  variable between `my_starter/` and `my_solution/` is the harness.

**Issues**:

- The app inherited from `my_starter/` is known to misbehave on at
  least one of window launch, document list, Q&A panel, or data
  directory. Verification is expected to fail on the first
  `./init.sh` or `npm run dev` run; that is the starting baseline,
  not a regression.

**Next session**:

1. Run `./init.sh`. Capture which step fails first and which feature
   it implicates.
2. Pick the highest-priority `not_started` feature in
   `feature_list.json` and drive it to `passing` with evidence.
3. Stop after one feature lands. Do not batch.
