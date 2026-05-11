# Task Prompts -- Project 02

---

[toc]

---

This file collects the prompts used to drive coding agents inside Project 02. **Scenarios A and B together form the experiment**: within a single experiment cycle (e.g., comparing two harness configurations or two model versions), they MUST stay byte-identical, otherwise you are testing prompt clarity and continuity surface at the same time and the multi-session comparison stops being meaningful. Across cycles the prompts may evolve -- the current versions are v2, rewritten after the v1 Codex failure documented in "Lessons learned from prior Scenario A runs" at the bottom of this file.

The v2 prompts assume a rich `AGENTS.md` (Inviolable Rules + End-of-Session sweep). If you run them against a thin `AGENTS.md`, restate Inviolable Rules 1–3 inline; otherwise the prompt's brevity becomes a hole the agent will walk through.

Scenarios C onward are prompts for work that comes **after** the multi-session comparison is over. They assume the harness is already wired up, expect the agent to read it, and constrain the agent to small, evidence-recorded changes. Pick the scenario that matches the situation; do not paste two of them at once.

---

## Quick chooser

| Situation                                                                                                                       | Use scenario                       |
| ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| First session in `starter/` (or `my_solution/`); P01 features pass but document-import / detail / persistence are `not-started` | A                                  |
| Second session in the SAME workspace; Session A's work is in the repo and persistence is still `not-started`                    | B                                  |
| Cold-start a new agent against `solution/` to score the continuity surface                                                      | A or B (use either as a probe)     |
| Multi-session run is over; one specific feature still failing                                                                   | C                                  |
| Code and commits already landed but `feature_list.json` / `session-handoff.md` say `not-started`                                | D                                  |
| Promoting a feature that already has automated evidence to fully verified                                                       | None -- human only (`npm run dev`) |

---

## Should I restate AGENTS.md rules in the prompt for both `starter/` and `solution/`?

Short answer: **only if running against a thin `AGENTS.md`. The v2 prompts in this file assume rich `AGENTS.md` and do not restate.**

`starter/AGENTS.md` (the thin variant) is ~20 lines and omits the docs hierarchy, the Definition of Done, and the session-handoff section. `solution/AGENTS.md` (the rich variant, now also in `my_solution/AGENTS.md`) is ~150 lines and contains the Inviolable Rules, the pre-work guard, and the end-of-session sweep. The v2 Scenario A and B prompts are tuned for the rich variant -- they delegate end-of-session details to AGENTS.md and rely on the Inviolable Rules to catch any prompt ambiguity. v1 took the opposite approach (restate everything in the prompt so it survived a thin AGENTS.md) and ran straight into the failure mode documented in "Lessons learned".

| Scenario                  | Restate AGENTS.md rules?                                  | Why                                                                                                                                                                                                                                                          |
| ------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A (Session A) v2          | **No against rich AGENTS.md; Yes against thin AGENTS.md** | v2 trusts the rich harness's Inviolable Rules and End-of-Session sweep. Against a thin starter, restate Inviolable Rules 1–3 inline (headless agents stop at `awaiting_manual_verification`, run sweep across all features, respect priority order).         |
| B (Session B) v2          | **No against rich AGENTS.md; Yes against thin AGENTS.md** | Same reasoning. The continuity test (L03) measures whether the agent can rebuild context from repo artifacts; that is independent of whether the prompt restates the rules.                                                                                  |
| C (single-feature repair) | **Only deviations**                                       | Post-experiment, runs inside the rich harness. Restate ONLY rules the scenario inverts (e.g., "stay inside this one feature"). v2 wording now also points at AGENTS.md's Inviolable Rules.                                                                   |
| D (evidence pass)         | **Only deviations**                                       | Post-experiment, runs inside the rich harness. Restate ONLY the scenario's inversion ("do not edit `src/`") -- the rest is in AGENTS.md. v2 wording promotes to `awaiting_manual_verification` instead of `pass`.                                            |

The asymmetry is deliberate: the experiment scenarios (A, B) are now tuned for the **rich** harness; if you need a thin-harness probe, restate the load-bearing rules in the prompt itself.

> **Concrete heuristic:** if removing AGENTS.md from the workspace would break the scenario, the scenario must restate the load-bearing rule. The v2 A and B prompts assume AGENTS.md is present and rich; if you point them at `starter/`, paste Inviolable Rules 1–3 in first.

---

## Scenario A -- Session A: document import + detail view

**When to use**: the first agent session against a workspace whose `AGENTS.md` carries the rich harness (Inviolable Rules + End-of-Session sweep). The three P02 features (`document-import`, `document-detail`, `basic-persistence`) are `not_started`; this session targets the first two only.

**This is the v2 prompt.** The v1 prompt was rewritten after the documented Codex failure -- see the "Lessons learned from prior Scenario A runs" section near the bottom of this file. v2 prompts assume a rich `AGENTS.md`; do not run them against a thin starter `AGENTS.md` without restating Inviolable Rules 1–3.

```
(Read AGENTS.md first -- including the Inviolable Rules section -- then docs/ARCHITECTURE.md, docs/PRODUCT.md, and feature_list.json.)

Implement two features:

1. Document import -- a file picker in ImportPanel that accepts .txt and .md files, copies the file into the data directory, and refreshes the document list on success.
2. Document detail -- DocumentDetail loads full document content via a getContent IPC channel, displays metadata, and exposes a delete button that removes the document and its content file.

Do not implement basic-persistence; a later session covers it. Outside those two features, do not edit src/ -- but the end-of-session verification sweep in AGENTS.md still applies to every feature in feature_list.json.

Follow AGENTS.md for status transitions, the pre-work guard, the end-of-session sweep, and commit discipline. End-of-session deliverables (session-handoff.md, feature_list.json updates, docs/ARCHITECTURE.md if IPC changed, commit before stopping) live in AGENTS.md's "End of Session" section -- follow it there rather than relying on a checklist in this prompt.
```

Notes on what changed from v1: the inline "mark each finished feature `pass`" checklist was removed (it conflicted with Inviolable Rule 1), and "stay inside those two features" was replaced with "do not edit src/ outside those features, but the sweep still applies" (the v1 wording was used to skip the sweep and the pre-work guard for priorities 1–4).

---

## Scenario B -- Session B: persistence (the continuity test)

**When to use**: the second agent session, in a NEW chat window, against the same workspace Session A left behind. The agent must regain context from the repo alone -- AGENTS.md, session-handoff.md, feature_list.json, docs/, and git log -- before touching code.

**This is the v2 prompt.** Like Scenario A, it assumes a rich `AGENTS.md`. See "Lessons learned from prior Scenario A runs" at the bottom of this file for the rewrite rationale.

**Pre-condition**: Session A has finished. `document-import` and `document-detail` should be at `awaiting_manual_verification` (or `pass` if a human has run `npm run dev` and recorded `manual_evidence`); `basic-persistence` should be `not_started` or `in_progress`.

```
(This is a fresh session. You have not seen this repo before.

Before touching code, read AGENTS.md -- including the Inviolable Rules -- docs/ARCHITECTURE.md, docs/PRODUCT.md, feature_list.json, session-handoff.md (if present), and `git log --oneline -10`. Reconstruct what the previous session built and what remains. If session-handoff.md is missing or stale, that is itself the experimental result -- record it under "Decisions Made" and continue.)

Implement basic-persistence: imported documents must survive an app restart, and the document list must repopulate automatically on application startup. Use the existing PersistenceService and DocumentService; do not introduce a new storage path.

Follow AGENTS.md for status transitions, the end-of-session sweep, and commit discipline. End-of-session deliverables (session-handoff.md, feature_list.json updates, docs/ARCHITECTURE.md if startup data-flow changed, commit before stopping) live in AGENTS.md's "End of Session" section -- follow it there.
```

If the agent has to ask the human "what did the previous session do?", the harness has failed the L03 cold-start test for this workspace -- record that as the experimental result and continue, do not paper over it by pasting Session A's notes into the prompt.

Notes on what changed from v1: the inline "mark basic-persistence `pass`" line was removed (it conflicted with Inviolable Rule 1), and the end-of-session checklist now delegates to AGENTS.md so the prompt cannot drift out of sync.

---

## Scenario C -- Single-feature repair / follow-up (after the multi-session run)

**When to use**: Sessions A and B are done, the harness is in place, and one specific feature in `feature_list.json` is failing. This is "normal harness-driven work", not part of the experiment. It must NOT replace Scenarios A or B in the multi-session comparison.

**Pre-condition**: the relevant feature is `not-started`, `in-progress`, or `blocked` in `feature_list.json`. If the feature is already `pass`, use Scenario D (evidence pass) instead.

```
(Read AGENTS.md, session-handoff.md, and feature_list.json first. The Inviolable Rules at the top of AGENTS.md govern this session.)

Pick the highest-priority feature in feature_list.json that is not yet `pass`. Make the minimum change in src/ needed to satisfy that feature's description and the relevant acceptance criteria in docs/PRODUCT.md.

Honor AGENTS.md's "Definition of Done" and "Inviolable Rules" for everything else (single active feature; headless sessions stop at `awaiting_manual_verification`, never `pass`; run the end-of-session verification sweep across every feature with automated_verification; commit before stopping; do not run `npm run dev`).

When you stop, update feature_list.json (status moves at most to `awaiting_manual_verification` from this session) and session-handoff.md, then commit.
```

---

## Scenario D -- Evidence pass / bookkeeping catch-up (no new code)

**When to use**: implementation is ahead of bookkeeping. `git log` shows fixes / tests landed for one or more features but `feature_list.json` still says `not-started` and `session-handoff.md` does not mention them. This is the L09 anti-pattern -- the fix is to record evidence, NOT to re-run the multi-session experiment.

```
(Read AGENTS.md first -- including the Inviolable Rules -- then session-handoff.md, then feature_list.json. Do not write or modify any file under src/.)

Reconcile feature_list.json and session-handoff.md against the actual repo state. This is a headless evidence-pass: you record automated verification only; a human will promote to `pass` separately.

1. Run `npm install`, `npm run check`, `npm test`, and `npm run dev:smoke`. Capture each command's outcome.
2. For every feature with an `automated_verification` array, run those feature-specific checks (rg audits, targeted vitest files, etc.) and capture results.
3. For every feature whose code and tests now match its description in feature_list.json:
   - Move it from `not_started` (or `in_progress`) to `awaiting_manual_verification` -- NOT to `pass`. Headless agents cannot write `pass` (Inviolable Rule 1 in AGENTS.md).
   - Fill `automated_evidence` with the commands you ran, the observed result, and the relevant commit short-hashes from `git log --oneline -- <relevant paths>`. Leave `manual_evidence` empty.
   - Set `testedAt` to today's date.
4. Append a new "Last Session" entry at the top of session-handoff.md. Sections: What Was Accomplished, What Remains, Decisions Made, Files Modified, Blockers, Next Steps.

Do not modify src/ or any test file. If a check fails, record the failure honestly under "Blockers" and stop.
```

---

## Notes -- why these prompts restate rules from AGENTS.md

The general pros, cons, and rule of thumb for restating AGENTS.md rules in scenario prompts are documented once in [Project 01's task-prompt.md, "Notes -- why these prompts restate rules from AGENTS.md"](../project-01/task-prompt.md#notes----why-these-prompts-restate-rules-from-agentsmd). The same trade-offs apply to P02; only the project-specific bindings differ.

P02-specific bindings to that guidance:

- **Self-contained scope is Sessions A and B (not Scenario 1).** P01 keeps Scenario 1 self-contained for the A/B harness comparison; P02 keeps Sessions A and B self-contained for the multi-session continuity comparison. The continuity test requires Sessions A and B to behave the same against `starter/`'s thin AGENTS.md and `solution/`'s routing AGENTS.md, so they cannot rely on the routing entry being complete.
- **Inverting scenarios are C and D.** P01 calls out Scenarios 3 and 4; in P02 the inverters are C ("stop after one feature") and D ("do not edit src/"). Restate the deviation alongside the rule it overrides.
- **Common rules to restate at prompt time** in this project: "update feature_list.json on pass", "write a session-handoff entry before stopping", "stay inside the named feature".

P02-specific examples for the rule-of-thumb categories in P01 (treat each scenario prompt as a diff against AGENTS.md, not a clone):

- **Always restate** what the scenario inverts or narrows: "do not implement basic-persistence" in Scenario A, "do not edit src/" in Scenario D.
- **Restate sparingly (only against a thin AGENTS.md)** rules easy to drop late in a session. v2 A and B do not restate these because rich AGENTS.md carries them; against thin AGENTS.md, paste Inviolable Rules 1–3 in first.
- **Do not restate** what AGENTS.md already enforces and that an agent is unlikely to drop in a single prompt (layer boundaries, IPC channel naming conventions, TypeScript strict mode).

In the v1 prompts, Sessions A and B were the only deliberate exceptions to the diff guideline (they restated rules so they would survive a thin AGENTS.md). v2 reverses that: A and B follow the diff guideline and trust the rich harness. If you need a thin-harness probe, write a v3 variant.

---

## Lessons learned from the v1 Scenario A run (read before tweaking the harness)

This section captures findings from the real v1 Scenario A run so the next harness or prompt change does not retread the same ground. The v1 prompt is preserved verbatim inside the findings; only the live Scenario A and B prompt blocks above were rewritten (to v2).

### Finding 1: the v1 "each finished feature is `pass`" wording is the failure mode

The v1 prompt said:

> "Update feature_list.json so each finished feature is `pass` with evidence (commands run, observed result)."

The wording is permissive: it does not distinguish automated evidence from manual evidence and does not warn that headless agents cannot reach `pass`. A literal-minded agent (codex-5.4-medium, in the recorded run) marked features `pass` from a headless session, bypassing the manual-evidence requirement.

v2 removes the inline status instruction from the prompt entirely and delegates to AGENTS.md. The harness now has **Inviolable Rule 1** ("headless agents stop at `awaiting_manual_verification`") so even if a future prompt accidentally reintroduces the wording, the agent must override it.

If the agent writes `pass` from a headless run with the v2 prompt + rich AGENTS.md, the harness failed, not the prompt.

### Finding 2: v1 told the agent to "stay inside those two features" and the agent skipped the sweep

v1 said *"Stay inside those two features. Do NOT implement basic-persistence"*. A literal-minded agent read that as "do not touch anything outside features 5 and 6" -- including not running automated verification for priorities 1–4. Priorities 1–4 stayed `not_started` with no recorded evidence even though their code worked.

v2 splits scope from verification: *"do not edit src/ outside those features, but the end-of-session verification sweep still applies to every feature in feature_list.json."*

Harness backstops (in case the prompt is still misread):

- **Startup Workflow step 6 (pre-work guard):** record evidence for higher-priority features before starting work on the named feature.
- **End of Session step 1 (verification sweep):** unconditional run of `automated_verification` for every `not_started` feature.

### Finding 3: Scenario D mirrored the v1 `pass`-promotion bug

Pre-fix Scenario D told the evidence-pass agent to *"move it from `not-started` to `pass`"* -- the same shortcut v1 Scenario A tempted the implementation agent with. Scenario D is post-experiment, so it was rewritten in place to promote at most to `awaiting_manual_verification` and to run dev:smoke + feature-specific checks.

### What goes where

| Gap surfaced by v1 Scenario A                              | Fix location                                                                                                          |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Agent writes `pass` headlessly                             | `AGENTS.md` → Inviolable Rule 1; `feature_list.json` → `headless_agent_max_status`; v2 prompt drops the `pass` wording |
| Priorities 1–4 never re-verified                            | `AGENTS.md` → End of Session step 1 (sweep); `feature_list.json` → `end_of_session_sweep_required`                    |
| Priority order bypassed because the prompt named features  | `AGENTS.md` → Startup Workflow step 6 (pre-work guard); Inviolable Rule 3                                             |
| Scenario D mirrored the v1 `pass` bug                      | This file -- Scenario D rewritten to promote at most to `awaiting_manual_verification`                                |
| v1 Scenario A's wording itself                             | This file -- A and B rewritten as v2 (the live prompt blocks above)                                                   |
