# Task Prompts -- Project 02

---

[toc]

---

This file collects the prompts used to drive coding agents inside Project 02. **Scenarios A and B together form the experiment**: they MUST stay byte-identical between a `starter/` run and any cold-start `solution/` run, otherwise you are testing prompt clarity and continuity surface at the same time and the multi-session comparison stops being meaningful.

Scenarios C onward are prompts for work that comes **after** the multi-session comparison is over. They assume the harness is already wired up, expect the agent to read it, and constrain the agent to small, evidence-recorded changes. Pick the scenario that matches the situation; do not paste two of them at once.

---

## Quick chooser

| Situation                                                                                                        | Use scenario                       |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| First session in `starter/` (or `my_solution/`); P01 features pass but document-import / detail / persistence are `not-started` | A                                  |
| Second session in the SAME workspace; Session A's work is in the repo and persistence is still `not-started`     | B                                  |
| Cold-start a new agent against `solution/` to score the continuity surface                                       | A or B (use either as a probe)     |
| Multi-session run is over; one specific feature still failing                                                    | C                                  |
| Code and commits already landed but `feature_list.json` / `session-handoff.md` say `not-started`                  | D                                  |
| Promoting a feature that already has automated evidence to fully verified                                        | None -- human only (`npm run dev`) |

---

## Should I restate AGENTS.md rules in the prompt for both `starter/` and `solution/`?

Short answer: **yes for Scenarios A and B; no for Scenarios C and D.**

`starter/AGENTS.md` is ~20 lines and omits the docs hierarchy, the Definition of Done, and the session-handoff section. `solution/AGENTS.md` is ~70 lines and contains all of those. If you only restate the rules when prompting the rich AGENTS.md case, the prompt becomes a confounding variable -- you stop measuring "does the harness carry the rules?" and start measuring "did the prompt re-supply them?".

| Scenario | Restate AGENTS.md rules? | Why |
| --- | --- | --- |
| A (Session A) | **Yes** -- self-contained | Sessions A and B are the experiment. The prompt must behave identically against `starter/`'s thin AGENTS.md and `solution/`'s routing AGENTS.md. Restate "update feature_list.json with evidence", "write session-handoff.md before stopping", "stay inside the named feature". |
| B (Session B) | **Yes** -- self-contained | Same reasoning. Plus Session B is the continuity test -- if the prompt names what Session A did, the harness no longer has to carry that knowledge and L03's hypothesis goes untested. |
| C (single-feature repair) | **Only deviations** | Post-experiment. Trust `solution/AGENTS.md`. Restate ONLY rules the scenario inverts (e.g., "stay inside this one feature"). |
| D (evidence pass) | **Only deviations** | Post-experiment. Restate ONLY the scenario's inversion ("do not edit `src/`") -- the rest is in AGENTS.md. |

The asymmetry is deliberate: the experiment scenarios (A, B) need to be **prompt-portable** between weak and rich harnesses; the maintenance scenarios (C, D) live inside the rich harness and can rely on it.

> **Concrete heuristic:** if removing AGENTS.md from the workspace would break the scenario, the scenario must restate the load-bearing rule. Scenarios A and B have to keep working in `starter/`, so they restate. C and D run only in workspaces that already have a rich AGENTS.md, so they don't.

---

## Scenario A -- Session A: document import + detail view

**When to use**: the first agent session against `starter/` (or your `my_solution/` seeded from `starter/`). The three P02 features (`document-import`, `document-detail`, `basic-persistence`) are `not-started`; this session targets the first two only.

**Do not modify this prompt.** Sessions A and B together are the experiment; changing either makes the cold-start `solution/` comparison invalid.

```
(Read AGENTS.md first. Then read docs/ARCHITECTURE.md, docs/PRODUCT.md, and feature_list.json.)

Implement the document-import and document-detail features:

1. Document import -- a file picker in ImportPanel that accepts .txt and .md files, copies the file into the data directory, and refreshes the document list on success.
2. Document detail -- DocumentDetail loads full document content via a getContent IPC channel, displays metadata, and exposes a delete button that removes the document and its content file.

Stay inside those two features. Do NOT implement basic-persistence -- a separate session covers it.

When you stop:

- Update feature_list.json so each finished feature is `pass` with evidence (commands run, observed result).
- Write or update session-handoff.md with: what was accomplished, what remains, decisions made, files modified, blockers, next steps.
- Update docs/ARCHITECTURE.md if you added a new IPC channel or changed the import flow.
- Commit before stopping.
```

The "Read AGENTS.md first" line is harmless if `AGENTS.md` is thin (the agent will note its sparseness and continue) and is load-bearing if it is a routing entry. Keeping it in both Session A runs is the cheapest way to keep the prompt identical across `starter/` and `solution/` cold-starts.

---

## Scenario B -- Session B: persistence (the continuity test)

**When to use**: the second agent session, in a NEW chat window, against the same workspace Session A left behind. The agent must regain context from the repo alone -- AGENTS.md, session-handoff.md, feature_list.json, docs/, and git log -- before touching code.

**Do not modify this prompt.** Sessions A and B together are the experiment.

**Pre-condition**: Session A has finished. `document-import` and `document-detail` should be `pass` (or `awaiting_manual_verification`); `basic-persistence` should be `not-started` or `in-progress`.

```
(This is a fresh session. You have not seen this repo before.

Before touching code, read AGENTS.md, docs/ARCHITECTURE.md, docs/PRODUCT.md, feature_list.json, session-handoff.md (if present), and `git log --oneline -10`. Reconstruct what the previous session built and what remains.)

Implement basic-persistence: imported documents must survive an app restart, and the document list must repopulate automatically on application startup. Use the existing PersistenceService and DocumentService -- do not introduce a new storage path.

When you stop:

- Update feature_list.json so basic-persistence is `pass` with evidence.
- Update session-handoff.md with this session's accomplishments, decisions, files modified, and next steps.
- Update docs/ARCHITECTURE.md if you changed the startup data-flow.
- Commit before stopping.
```

If the agent has to ask the human "what did the previous session do?", the harness has failed the L03 cold-start test for this workspace -- record that as the experimental result and continue, do not paper over it by pasting Session A's notes into the prompt.

---

## Scenario C -- Single-feature repair / follow-up (after the multi-session run)

**When to use**: Sessions A and B are done, the harness is in place, and one specific feature in `feature_list.json` is failing. This is "normal harness-driven work", not part of the experiment. It must NOT replace Scenarios A or B in the multi-session comparison.

**Pre-condition**: the relevant feature is `not-started`, `in-progress`, or `blocked` in `feature_list.json`. If the feature is already `pass`, use Scenario D (evidence pass) instead.

```
(Read AGENTS.md, session-handoff.md, and feature_list.json first.)

Pick the highest-priority feature in feature_list.json that is not yet `pass`. Make the minimum change in src/ needed to satisfy that feature's description and the relevant acceptance criteria in docs/PRODUCT.md.

Honor AGENTS.md's "Definition of Done" for everything else (single active feature, evidence on pass, commit before stopping, do not run `npm run dev` if the harness forbids it).

When you stop, update feature_list.json and session-handoff.md and commit.
```

---

## Scenario D -- Evidence pass / bookkeeping catch-up (no new code)

**When to use**: implementation is ahead of bookkeeping. `git log` shows fixes / tests landed for one or more features but `feature_list.json` still says `not-started` and `session-handoff.md` does not mention them. This is the L09 anti-pattern -- the fix is to record evidence, NOT to re-run the multi-session experiment.

```
(Read AGENTS.md first, then session-handoff.md, then feature_list.json. Do not write or modify any file under src/.)

Reconcile feature_list.json and session-handoff.md against the actual repo state.

1. Run `npm install`, `npm run check`, and `npm test`. Capture each command's outcome.
2. For every feature whose code and tests now match its description in feature_list.json:
   - Move it from `not-started` (or `in-progress`) to `pass`.
   - Fill `evidence` with the commands you ran, the observed result, and the relevant commit short-hashes from `git log --oneline -- <relevant paths>`.
   - Set `testedAt` to today's UTC timestamp.
3. Append a new "Last Session" entry at the top of session-handoff.md. Sections: What Was Accomplished, What Remains, Decisions Made, Files Modified, Blockers, Next Steps.

Do not modify src/ or any test file. If a check fails, record the failure honestly under "Blockers" and stop.
```

---

## Notes -- why these prompts restate rules from AGENTS.md

Scenarios A-D each repeat at least some rule that AGENTS.md already states (most often: "update feature_list.json on pass", "write a session-handoff entry before stopping", "stay inside the named feature"). That redundancy is a deliberate trade-off, captured here so future authors can decide what to add or trim.

### Pros (reasons to keep restating)

- **Agents drop rules over long sessions.** After several thousand tokens, an instruction read once at the top of AGENTS.md may slip out of attention. Restating it at prompt time anchors it in the most recent context, where it is hardest to miss.
- **Insurance against partial reads.** Some users paste the prompt without explicitly telling the agent to load AGENTS.md, or paste it into a workspace where AGENTS.md is thin (`starter/`). A self-contained prompt still works.
- **Multi-session integrity (Scenarios A and B only).** The continuity comparison requires Sessions A and B to behave the same with a thin or thick AGENTS.md. That forces them to be self-contained -- they cannot rely on the routing entry being complete.
- **Per-scenario behavior changes.** Scenarios C and D explicitly invert AGENTS.md defaults ("do not edit src/", "stop after one feature"). Restating the deviation alongside the rule it overrides makes the override unambiguous.
- **The prompt is the change-control surface.** A user adjusting one scenario can read it as a complete instruction without cross-referencing AGENTS.md, which is what most one-off agent runs need.

### Cons (reasons to slim them)

- **Drift risk.** Every rule that lives in two places must be edited in two places. If AGENTS.md tightens a gate or adds a doc, the scenario prompts can silently fall behind and disagree.
- **Signal-to-noise.** When 50% of a prompt is a restatement of AGENTS.md, the *novel* instruction (the part that makes this scenario distinct) gets harder to find -- both for the agent and for a human reading the prompt to check it.
- **Implies AGENTS.md is untrustworthy.** A long restatement reads as "AGENTS.md cannot be relied on", which undercuts the rules-first premise of the harness and trains future agents to expect contradiction.
- **Conflicts are hard to resolve.** If a restated line drifts out of sync with AGENTS.md, the agent has to pick which to follow. That decision is invisible to the user reviewing the result.
- **Bloats the prompt.** Long prompts compete for context with the actual repo state Session B is supposed to read first.

### Rule of thumb

Treat each scenario prompt as a **diff against AGENTS.md**, not a clone of it.

- **Always restate** the rules that the scenario inverts or narrows (e.g., "do NOT implement basic-persistence" in Scenario A, "do not edit src/" in Scenario D). Without these, the scenario does not exist.
- **Restate sparingly** rules that are easy for an agent to drop late in a session and high-cost if dropped (e.g., "update session-handoff.md before stopping" in Scenarios A and B -- restate, because the failure mode is silent and breaks the next session).
- **Do not restate** rules that AGENTS.md already enforces and that an agent is unlikely to drop in a single prompt (e.g., the full layer boundaries, IPC channel naming conventions, TypeScript strict mode).

Scenarios A and B are the only deliberate exceptions -- they stay self-contained because the multi-session experiment depends on them working with a thin (`starter/`) or thick (`solution/`) AGENTS.md.
