# Projects: Focus Map (P01 → P06)

---

[toc]

---

Each project is the **same Electron knowledge-base app** evolving forward. P(N+1)'s starter = P(N)'s solution, so features added in earlier projects are _carried, not redone_ later. The pedagogical focus shifts at each step from "static rules" → "readable workspace" → "session continuity" → "runtime feedback" → "self-verification" → "full harness + ablation".

## Per-project focus

| #       | Lectures | Title                              | New feature work                                                                                                                 | New harness mechanism (the actual lesson)                                                                                                        |
| ------- | -------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **P01** | L01–L02  | Prompt-Only vs. Rules-First        | App shell only: `window-launch`, `document-list`, `question-panel`, `data-directory`                                             | `AGENTS.md` + `init.sh` + `feature_list.json` + `codex-progress.md` (or `claude-progress.md`) + `docs/ARCHITECTURE.md` — measure the gap between "just a prompt" and "15 min of rules first". The lecture-level summary lists 3 files; **P01's experiment README requires 5** — see `project-01/README.md`. |
| **P02** | L03–L04  | Agent-Readable Workspace           | `document-import`, `document-detail`, `basic-persistence`                                                                        | `ARCHITECTURE.md` + `PRODUCT.md` + `session-handoff.md` — split one giant instruction file into focused docs; agent picks up where it left off   |
| **P03** | L05–L06  | Multi-Session Continuity           | `document-chunking`, `metadata-extraction`, `indexing-status-ui`, `grounded-qa`                                                  | `feature_list.json` as scope/verification gate (one feature at a time, no "pass" without evidence) + per-session init phase                      |
| **P04** | L07–L08  | Runtime Feedback Corrects Behavior | (no big new product features — focus is on **a planted runtime bug** + observability)                                            | Startup/import/indexing logs, error states, layer boundaries; agent uses runtime signals to fix itself instead of guessing                       |
| **P05** | L09–L10  | Grounded Q&A Verification          | One substantive upgrade (multi-turn chat **or** citation panel redesign **or** filter) — kept identical across runs              | **Role separation**: single-role → gen+eval → plan+gen+eval, run 3× to measure each role's marginal value                                        |
| **P06** | L11–L12  | Capstone: Full Harness + Ablation  | `conversation-history`, `feedback-collection`, `structured-logging`, `clean-state-reset`, `benchmark-scripts`, `cleanup-scanner` | Assemble all 5 prior mechanisms; benchmark weak vs. strong harness; **ablation** — remove one component at a time to see which actually mattered |

## How to avoid repeating yourself

- **Don't re-debate app features across projects.** The feature list is cumulative — P03 already has chunking + grounded-QA, so by P05/P06 those are _infrastructure_, not the work.
- **Each project's "interesting work" is the harness mechanism column, not the feature column.** If you find yourself polishing UI in P04, you've drifted — P04's point is the planted bug + logs.
- **The A/B (or A/B/C) comparison is the deliverable.** Every project asks you to run twice (P05 thrice) and report the delta. Skipping the "no-harness" run defeats the lesson.
- **Concepts that retire after their project:**
  - P01's `init.sh` / minimal `AGENTS.md` → absorbed into P02's split docs; don't re-justify them.
  - P02's `session-handoff.md` → generalized into P03's continuous progress log.
  - P03's verification-gated `feature_list.json` → just _the way you work_ by P04+.
- **Concepts that compound (don't drop them in later projects):** rules-first prep (P01), readable workspace (P02), feature-gated verification (P03), runtime logs (P04), evaluator role (P05). P06's ablation only works if all five are still in place.

## Practical rule of thumb for your runs

When starting P0N's `my_solution`, copy forward your P0(N-1) `my_solution` and only add the **new harness mechanism + new features in the table row**. If a fix or a feature also applies to P0(N-1), it's a sign it belonged there, not here.

---

## Concrete artifacts: what changes between `starter/` and `solution/`

The shape of each project's `starter/` vs. `solution/` tree is itself a hint about the focus. New files appearing in `solution/` (and not in `starter/`) are usually the harness mechanism the project wants you to build.

| #       | New files in `solution/` (vs. its own `starter/`)                                                                                                            | What that tells you                                                                                                                                                                                                                       |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P01** | Course `solution/`: `AGENTS.md`, `CLAUDE.md`, `init.sh`, `feature_list.json`, `claude-progress.md`, `docs/ARCHITECTURE.md`, `docs/PRODUCT.md` — note this is **P02-grade** (already includes `PRODUCT.md`, which P01's own README argues against). `my_solution/` is leaner and stricter: same files minus `CLAUDE.md` and `docs/PRODUCT.md`, with much harder gates. | The starter is just code; the solution adds **the rules-first prep itself**. The UI/feature delta is small — the lesson is the prep, not the code. `ARCHITECTURE.md` earns its place even at P01 because it stops cross-layer violations (renderer importing `fs`, etc.) — P01's README calls it the "highest-ROI doc to add first". |
| **P02** | `session-handoff.md`                                                                                                                                         | Starter already has AGENTS.md + feature_list.json + `docs/`. The new artifact is **the handoff file** — the bridge between two sessions on the same task.                                                                                 |
| **P03** | `claude-progress.md`, `clean-state-checklist.md`, `init.sh`, `session-handoff.md`                                                                            | A **continuous progress log** plus an **init/exit ritual**. The single handoff doc from P02 is now a running journal; the checklist makes "leave a clean state" enforceable.                                                              |
| **P04** | `docs/ARCHITECTURE.md`, `clean-state-checklist.md` (and a **planted runtime bug** in `src/`)                                                                 | Starter even drops `docs/` — you only get `AGENTS.md`. The solution adds the architecture doc + checklist; the real change is in `src/` where logs and layer boundaries appear. **Look for a bug the starter ships with.**                |
| **P05** | `solution/` is **three sibling directories**: `single-role/`, `gen-eval/`, `plan-gen-eval/`. Each adds `evaluator-rubric.md`; `plan-gen-eval/` also adds `sprint-contract.md` | The solution is **three runs of the same feature**, not one codebase. The artifacts that grow with each variant (rubric → sprint contract) are the roles being added.                                                                     |
| **P06** | `CLAUDE.md`, `claude-progress.md`, `clean-state-checklist.md`, `evaluator-rubric.md`, `feature_list.json`, `init.sh`, `session-handoff.md`, full `docs/` (ARCHITECTURE + PRODUCT + RELIABILITY) | Capstone: **everything from P01–P05 reappears in one repo**. If your P06 solution is missing any of these, you've skipped a mechanism. The new piece is `RELIABILITY.md` + benchmark/cleanup scripts.                                     |

---

## Symptoms you'll see in the app (and the prompts to expect)

What an agent run actually *looks like* at each stage — useful to recognize when you're in the right project vs. drifting into another.

| #       | What the running app looks like in `starter/`                                                                                          | What it looks like in `solution/`                                                                                          | Typical "problem" the project plants                                                                                                                                                                                                |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P01** | Window doesn't open, or opens with placeholder list/Q&A. No data dir created.                                                          | Window opens, two-pane layout, empty document list, Q&A field disabled or stub-replying.                                   | Agent invents a different layout, picks the wrong process boundary (UI in main process), or skips creating `data/`.                                                                                                                 |
| **P02** | Import button missing or no-op; clicking a doc shows nothing; relaunch wipes state.                                                    | Import dialog works, doc detail shows file contents, state survives restart.                                               | Agent forgets to persist on quit, or persists in the wrong place; second-session agent re-implements features the first session already wrote.                                                                                      |
| **P03** | Q&A returns answers with **no citations**; status bar has no indexing indicator; chunks invisible.                                     | Status bar shows `indexing 3/12…`; answers cite source chunks; metadata visible per doc.                                   | Agent marks `grounded-qa` "done" with hardcoded citations; chunking silently truncates long docs; no test evidence in `claude-progress.md`.                                                                                         |
| **P04** | App "looks fine" but a feature is silently broken (e.g. import succeeds but indexing never runs, or a renderer reaches into the main process). No logs to tell you why. | Structured logs print on startup/import/index; the planted bug is fixed; layer boundaries enforced. | Without logs, the agent guesses and "fixes" the wrong thing; with logs, it can see the actual failure. The whole project is about making invisible failure visible.                                                                |
| **P05** | One implementation of the chosen upgrade (e.g. multi-turn chat) — works, but no second opinion on whether it's actually correct.       | **Three** implementations: single-role, gen+eval, plan+gen+eval. Same feature, different oversight.                        | In `single-role/` the agent declares victory early; in `gen-eval/` the evaluator catches missing edge cases; in `plan-gen-eval/` scope creep is constrained by the sprint contract.                                                  |
| **P06** | Weak-harness baseline run: agent skips features, no progress log, no clean-state pass.                                                 | Full app: convo history, feedback thumbs, structured JSON logs, clean-state reset button, reproducible benchmark output.   | Ablation reveals which mechanism mattered: e.g. removing `feature_list.json` causes scope drift; removing logs causes false-positive completion claims; removing `clean-state-checklist.md` leaves stale `data/` between runs.       |

---

## Quick "am I in the right project?" check

- **Polishing UI?** → Probably P01 or P02. If you're in P04+, stop.
- **Writing handoff/progress markdown?** → P02 (handoff) or P03 (continuous log). Don't redo this in P04+; just keep updating it.
- **Adding console.log / structured logs?** → P04. Don't add observability in P03 — that's next project's lesson.
- **Splitting work across roles or running the same task 3×?** → P05 only. P03/P04 should be single-agent runs.
- **Running benchmarks or removing a harness piece on purpose?** → P06 only. Earlier projects don't need ablation.
