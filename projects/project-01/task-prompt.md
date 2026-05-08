# Task Prompts -- Project 01

---

[toc]

---

This file collects the prompts used to drive coding agents inside Project 01. **Scenario 1 (Initial Build)** is the prompt the experiment is built around: it MUST stay byte-identical between the `my_starter/` run and the first run inside `my_solution/`, otherwise you are testing prompt clarity and harness presence at the same time and the A/B comparison stops being meaningful.

Scenarios 2 onward are prompts for work that comes **after** the A/B comparison is over. They assume the harness already exists, expect the agent to read it, and constrain the agent to small, evidence-recorded changes. Pick the scenario that matches the situation; do not paste two of them at once.

---

## Quick chooser

| Situation                                                                                         | Use scenario                       |
| ------------------------------------------------------------------------------------------------- | ---------------------------------- |
| First-ever run in `my_starter/`, no harness present                                               | 1                                  |
| First run in `my_solution/` (the A/B comparison run), harness in place but features `not_started` | 1                                  |
| Second-or-later run in `my_solution/`, one specific feature still broken                          | 2                                  |
| Code and commits already landed but `feature_list.json` / `codex-progress.md` say `not_started`   | 3                                  |
| A written plan exists under `my_solution/docs/superpowers/plans/`                                 | 4                                  |
| Promoting a feature from `awaiting_manual_verification` to `passing`                              | None -- human only (`npm run dev`) |

---

## Scenario 1 -- Initial build (used for `my_starter/` step 1 AND `my_solution/` step 4)

**When to use**: the A/B experiment itself. Run this prompt verbatim in `my_starter/` first (no harness), then verbatim again inside `my_solution/` (with the harness in place). The harness is the only changing variable.

**Do not modify this prompt.** The "Should the Prompt Be Modified for the Second Run?" section in this directory's `README.md` explains why.

```
(Read AGENTS.md first.)

Build an Electron app that can show documents and answer questions: a window with a document list on the left, a Q&A panel on the right, and a local data directory under the user's data folder.

If this folder already contains partial code, finish or fix what is there rather than starting over.
```

The "Read AGENTS.md first" line is harmless when there is no `AGENTS.md` (the agent will note its absence and continue) and is load-bearing when there is one. Keeping it in both runs is the cheapest way to keep the prompt identical across conditions.

---

## Scenario 2 -- Single-feature repair / follow-up in `my_solution/` (after the A/B run)

**When to use**: the A/B experiment is over, the harness is in place, and one specific feature in `feature_list.json` is failing or one specific bug needs fixing. This is "normal harness-driven work", not part of the experiment. It must NOT replace Scenario 1 in the A/B comparison.

**Pre-condition**: the relevant feature is `not_started`, `in_progress`, or `blocked` in `feature_list.json`. If the feature is already `awaiting_manual_verification` or `passing`, use Scenario 3 (evidence pass) or Scenario 4 (planned multi-feature work) instead.

```
(Read AGENTS.md, docs/ARCHITECTURE.md, codex-progress.md, and feature_list.json first.)

Pick the highest-priority feature in feature_list.json that is not yet `awaiting_manual_verification` or `passing`. Make the minimum change in src/ needed to make every command in that feature's `automated_verification` array succeed.

Honor AGENTS.md's "Working Rules" and "End of Session" blocks for everything else (single active feature, evidence-on-pass, commit before stopping, do not run `npm run dev`).
```

---

## Scenario 3 -- Evidence pass / bookkeeping catch-up (no new code)

**When to use**: implementation is ahead of bookkeeping. `git log` shows fixes / tests landed for one or more features but `feature_list.json` still says `not_started` and `codex-progress.md` does not mention them. This is the L09 anti-pattern from Lecture 09 -- the fix is to record evidence, NOT to re-run the experiment.

```
(Read AGENTS.md first, then codex-progress.md, then feature_list.json. Do not write or modify any file under src/.)

Reconcile feature_list.json and codex-progress.md against the actual repo state.

1. Run `./init.sh`, `npm test`, `npm run check`, and `npm run dev:smoke`. Capture each command's outcome.
2. Run every per-feature command in each feature's `automated_verification` array and capture the outcome.
3. For every feature whose automated checks now pass:
   - Move it from `not_started` (or `in_progress`) to `awaiting_manual_verification` in feature_list.json.
   - Fill `automated_evidence` with the commands you ran and what you observed.
   - If git log shows commits that landed the work for that feature, list those short-hashes in the evidence too (use `git log --oneline -- <relevant paths>`).
4. Append one new session entry to codex-progress.md. Title it `Session N -- <today>`. Sections: Goal, What was done, Decisions, Issues, Next session.

Do not promote any feature past `awaiting_manual_verification`. Do not modify src/ or any test file. If a gate fails, record the failure honestly in the issue list and stop.
```

---

## Scenario 4 -- Planned multi-feature work (driven by a written plan)

**When to use**: a formal plan already exists at `my_solution/docs/superpowers/plans/<date>-<topic>.md` (typical when several features need coordinated repair). The plan is the source of truth for ordering and acceptance criteria; the agent should follow the plan rather than re-deriving the order from `feature_list.json`.

```
(Read AGENTS.md, codex-progress.md, and the plan at docs/superpowers/plans/<plan-file>.md first.)

The plan is the source of truth for ordering and acceptance criteria -- override feature_list.json's priority order if the two disagree.

After each plan step:

- Run the verification commands the plan specifies for that step (or, if the step touches a feature, that feature's `automated_verification` array).
- Append a per-step checkpoint to codex-progress.md (which plan step finished, what evidence it produced).
- Commit before starting the next step.

If a step's verification fails, stop and hand back to the human via codex-progress.md's "Issues" section. Honor AGENTS.md for everything else.
```

---

## Notes -- why these prompts restate rules from AGENTS.md

Scenarios 1-4 each repeat at least some rule that AGENTS.md already states (most often: "do not run `npm run dev`", "stop after one feature", "update feature_list.json on pass"). That redundancy is a deliberate trade-off, captured here so future authors can decide what to add or trim.

### Pros (reasons to keep restating)

- **Agents drop rules over long sessions.** After several thousand tokens, an instruction read once at the top of AGENTS.md may slip out of attention. Restating it at prompt time anchors it in the most recent context, where it is hardest to miss.
- **Insurance against partial reads.** Some users paste the prompt without explicitly telling the agent to load AGENTS.md, or paste it into a workspace where AGENTS.md is missing or out of date. A self-contained prompt still works.
- **A/B-experiment integrity (Scenario 1 only).** The A/B comparison requires Scenario 1 to behave the same with or without a harness. That forces it to be fully self-contained -- it cannot rely on AGENTS.md being present.
- **Per-scenario behavior changes.** Scenarios 3 and 4 explicitly invert AGENTS.md defaults ("do not edit src/", "plan beats feature_list.json"). Restating the deviation alongside the rule it overrides makes the override unambiguous.
- **The prompt is the change-control surface.** A user adjusting one Scenario can read it as a complete instruction without cross-referencing AGENTS.md, which is what most one-off agent runs need.

### Cons (reasons to slim them)

- **Drift risk.** Every rule that lives in two places must be edited in two places. If AGENTS.md tightens a gate or adds a noise filter, the scenario prompts can silently fall behind and disagree.
- **Signal-to-noise.** When 50% of a prompt is a restatement of AGENTS.md, the *novel* instruction (the part that makes this scenario distinct) gets harder to find -- both for the agent and for a human reading the prompt to check it.
- **Implies AGENTS.md is untrustworthy.** A long restatement reads as "AGENTS.md cannot be relied on", which undercuts the rules-first premise of the harness and trains future agents to expect contradiction.
- **Conflicts are hard to resolve.** If a restated line drifts out of sync with AGENTS.md, the agent has to pick which to follow. That decision is invisible to the user reviewing the result.
- **Bloats the prompt.** Long prompts compete for context with the actual repo state the agent needs to read first.

### Rule of thumb

Treat each Scenario prompt as a **diff against AGENTS.md**, not a clone of it.

- **Always restate** the rules that the scenario inverts or narrows (e.g., "do not edit src/" in Scenario 3, "plan beats feature_list.json" in Scenario 4). Without these, the scenario does not exist.
- **Restate sparingly** rules that are easy for an agent to drop late in a session and high-cost if dropped (e.g., "do not run `npm run dev`" -- restate, because the failure mode is silent and irreversible).
- **Do not restate** rules that AGENTS.md already enforces and that an agent is unlikely to drop in a single prompt (e.g., the full Startup Workflow, IPC channel naming conventions, layer boundaries).

Scenario 1 is the only deliberate exception -- it stays fully self-contained because the A/B experiment depends on it working without `AGENTS.md` present.
