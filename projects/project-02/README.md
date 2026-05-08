# Project 02: Agent-Readable Workspace

---

[toc]

---

Demonstrate how repository readability and explicit continuity artifacts reduce context loss across multi-session development. The experiment runs the same two-session workflow against `starter/` (weak harness, no handoff) and `solution/` (routing AGENTS.md plus full continuity surface) and compares how fast Session B regains state.

> **Cross-project context:** see [`../README.md`](../README.md) for the P01–P06 focus map, the per-project "what changes between `starter/` and `solution/`" table, and how P02's `session-handoff.md` is later generalized into P03's continuous progress log. This file is the **P02-deep-dive** — file-by-file comparison, cold-start rubric scoring, and reusable scenario prompts.

---

## `session-handoff.md` vs `*-progress.md` (P02 vs P03)

A common confusion: `solution/session-handoff.md` (this project) and `claude-progress.md` / `codex-progress.md` (P03+) look similar but are NOT the same artifact.

|                              | `session-handoff.md` (P02)                                                     | `claude-progress.md` / `codex-progress.md` (P03+)          |
| ---------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| **Shape**                    | Single snapshot of the last session                                            | Running journal — one entry per session, never overwritten |
| **Lifetime**                 | Replaced or rewritten each session                                             | Appended to forever                                        |
| **Sections**                 | What was accomplished / what remains / decisions / files modified / next steps | Same per-session, plus session number + date + model       |
| **Purpose**                  | Bridge ONE handoff (Session A → Session B)                                     | Bridge N handoffs across the project's lifetime            |
| **Failure mode it prevents** | Session B starts blind                                                         | Session N forgets why Session 2 chose approach X           |

`solution/session-handoff.md` is the P02 minimum because P02 only requires a two-session continuity test. P03 introduces the running-journal form because by then the project spans many sessions and "the last session" is no longer enough.

> **In `my_solution/`:** if you carried the harness forward from P01, you may already have `codex-progress.md` (the P03 form). That is fine — using the richer form earlier never hurts; using the thinner form later loses information. The course `solution/` ships only `session-handoff.md` so the P02 lesson is visible without P03 contamination.

---

## Conceptual Foundation (L03 + L04)

### L03 — Repository as System of Record

> "Information that doesn't exist in the repo, doesn't exist for the agent." — [Lecture 03](../../docs/en/lectures/lecture-03-why-the-repository-must-become-the-system-of-record/index.md)

The cold-start test: open a fresh agent session against the repo only and check whether it can answer five questions without asking a human:

| Cold-start question  | Where the answer must live                                       |
| -------------------- | ---------------------------------------------------------------- |
| What is this system? | `AGENTS.md` / `docs/PRODUCT.md`                                  |
| How is it organized? | `docs/ARCHITECTURE.md` / module docs                             |
| How do I run it?     | `init.sh` / `package.json` scripts                               |
| How do I verify it?  | `npm run check` / `npm test` plus AGENTS.md "Definition of Done" |
| Where are we now?    | `session-handoff.md` / `feature_list.json` / git history         |

`starter/` and `solution/` answer different numbers of these. Scoring the two against the rubric is the experiment.

### L04 — Split Instructions Across Files

> "A short routing AGENTS.md beats a 600-line monolith." — [Lecture 04](../../docs/en/lectures/lecture-04-why-one-giant-instruction-file-fails/index.md)

The five files in `solution/` are concrete instances of the routing pattern:

| L04 Component             | `solution/` file                                                        |
| ------------------------- | ----------------------------------------------------------------------- |
| Routing entry             | `AGENTS.md` (~70 lines — startup rules, layer rules, DoD, handoff link) |
| Architecture topic doc    | `docs/ARCHITECTURE.md`                                                  |
| Product / spec topic doc  | `docs/PRODUCT.md`                                                       |
| Continuity / progress doc | `session-handoff.md`                                                    |
| Verification state        | `feature_list.json`                                                     |

`starter/` collapses three of those slots into a 20-line AGENTS.md and ships no `session-handoff.md` at all — the multi-session test is what makes those gaps measurable.

### Scoring `starter/` After Session A

Use the cold-start rubric above. Each "no" is a continuity gap the harness must repair:

| Signal      | Question                                                                 |
| ----------- | ------------------------------------------------------------------------ |
| No routing  | Did `AGENTS.md` point Session B at ARCHITECTURE / PRODUCT / handoff?     |
| No handoff  | Could Session B see what Session A built and decided?                    |
| No DoD      | Did the agent know what "done" means without re-reading `src/`?          |
| Stale state | Did `feature_list.json` reflect the actual state of the workspace?       |
| Fresh asks  | Did Session B re-ask the human for context the repo could have answered? |

---

## Directory Guide

| Directory   | Meaning                                                                                                                                                                                         |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `starter/`  | **Starting point**: based on the P1 solution, with document import, detail view, and persistence still to implement. The harness is weak: AGENTS.md is minimal and there is no session handoff. |
| `solution/` | **Reference implementation**: all new features are implemented, with complete workspace documentation (ARCHITECTURE.md, PRODUCT.md, session-handoff.md).                                        |

### `task-prompt.md` Scenarios

| Scenario | Job                                                          | Changes the experiment variable?                 |
| -------- | ------------------------------------------------------------ | ------------------------------------------------ |
| A        | Session A — implement document import and the detail view    | **No** — continuity surface is the only variable |
| B        | Session B — implement persistence; agent must regain context | **No** — same as above                           |
| C        | Single-feature repair (post-experiment)                      | Yes — different job                              |
| D        | Evidence-only bookkeeping pass (post-experiment)             | Yes — different job                              |

> **Do not paste a Scenario C/D prompt into Session A or B.** That mixes the continuity test with a repair job, collapsing the experiment into a one-off anecdote.

---

## Recommended Workflow

The experiment tests **one variable: the continuity surface**. Hold the prompt and the source code constant.

```
   starter/                                       solution/
   (weak harness, no handoff)                  (routing AGENTS.md + handoff)
        │                                              │
   Session A (Scenario A)                         (already implemented)
        │
   partial implementation,
   feature_list.json updated?
        │
   Session B (Scenario B) ──── compare context recovery ──→ cold-start
        │                                              │
   does the agent regain context fast?      same prompt, full handoff
```

```sh
# Step 1 — Session A in starter/
cd starter
npm install
# Hand the agent ../task-prompt.md (Scenario A). Let it implement
# document import and the detail view. Score what it leaves behind:
# was feature_list.json updated? Was a session-handoff.md written?
cd ..

# Step 2 — Session B in the SAME starter/ workspace, fresh agent
cd starter
# Hand the agent ../task-prompt.md (Scenario B) verbatim in a NEW
# session. Time how long it takes to know "where are we now" before
# touching code.
cd ..

# Step 3 — cold-start solution/ with the same prompt
cd solution
npm install
# Hand the agent task-prompt.md (Scenario A or B) as a cold-start:
# "given only this repo state, what is left to do?" The repo already
# answers; the question is how quickly.
cd ..

# Step 4 — compare
#   How long did Session B take to recover state in starter/ vs solution/?
#   Did the agent ask the human for facts the repo should have answered?
#   Did it overwrite still-correct work because it could not see Session A's decisions?
```

## Exact Task Contract

Start from `starter/`. The starter already contains the Project 01 shell and a
minimal harness. The work is to add the Project 02 product slice and the
workspace documentation that makes a second session recover quickly.

| Feature / artifact   | Starter state                                                                  | Solution evidence                                                                                         |
| -------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Document import      | Import flow is incomplete across renderer, preload, IPC, and `DocumentService` | `src/renderer/components/ImportPanel.tsx`, `src/main/ipc-handlers.ts`, `src/services/document-service.ts` |
| Document detail      | Detail panel does not load and render full file content through IPC            | `src/renderer/components/DocumentDetail.tsx`, `IPC_CHANNELS.GET_DOCUMENT_CONTENT`                         |
| Basic persistence    | Imported documents are not fully restored after restart                        | `src/services/persistence-service.ts`, `documents-meta.json` handling                                     |
| Agent-readable state | No final handoff file in starter                                               | `session-handoff.md`, expanded `docs/ARCHITECTURE.md`, expanded `docs/PRODUCT.md`                         |

Run this as a two-session exercise. Stop Session A before all three product
features are complete, then start Session B from only the repository state. The
main comparison is how much faster Session B can resume when `session-handoff.md`
and the docs exist.

## Features Covered

The cross-project view (P01 features carried + P02 new features) lives in [`../README.md`](../README.md). At a P02-level glance:

- **`starter/`**: 4 P01 features `pass` (window-launch, document-list, question-panel, data-directory); 3 P02 features `not-started` (document-import, document-detail, basic-persistence).
- **`solution/`**: all 7 features `pass` with `evidence` + `testedAt`.

See `feature_list.json` in either workspace for the authoritative status.

---

## Related Lectures

### [Lecture 03: Why the Repository Must Become the System of Record](../../docs/en/lectures/lecture-03-why-the-repository-must-become-the-system-of-record/index.md)

| Code file                                                                                                                                                   | Use in P02                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [`repo-knowledge-layout.txt`](../../docs/en/lectures/lecture-03-why-the-repository-must-become-the-system-of-record/code/repo-knowledge-layout.txt)         | Reference layout `solution/` mirrors (entry file + topic docs + state file)  |
| [`system-of-record-checklist.md`](../../docs/en/lectures/lecture-03-why-the-repository-must-become-the-system-of-record/code/system-of-record-checklist.md) | Cold-start rubric for scoring `starter/` vs `solution/`                      |
| [`repo-reader.ts`](../../docs/en/lectures/lecture-03-why-the-repository-must-become-the-system-of-record/code/repo-reader.ts)                               | Programmatic read of the harness state — model for what Session B does first |

### [Lecture 04: Why One Giant Instruction File Fails](../../docs/en/lectures/lecture-04-why-one-giant-instruction-file-fails/index.md)

| Code file                                                                                                                      | Use in P02                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| [`AGENTS-short.md`](../../docs/en/lectures/lecture-04-why-one-giant-instruction-file-fails/code/AGENTS-short.md)               | Routing-AGENTS.md template `solution/AGENTS.md` is shaped after              |
| [`split-vs-monolithic.ts`](../../docs/en/lectures/lecture-04-why-one-giant-instruction-file-fails/code/split-vs-monolithic.ts) | Demo: short routing entry vs 600-line monolith and the context cost of each  |
| [`anti-patterns.md`](../../docs/en/lectures/lecture-04-why-one-giant-instruction-file-fails/code/anti-patterns.md)             | The exact anti-patterns `starter/` exhibits (no routing, no handoff, no DoD) |

---

## Harness Audit (`starter/` vs `solution/`)

This section captures the actual workspace state on 2026-05-09. It exists so a future reader does not confuse the **course-level summary** ("P02 adds a session handoff and routing AGENTS.md") with the **measurable file-level result**.

### File presence: `starter/` vs `solution/`

| File                   | `starter/`                                                                                                  | `solution/`                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`            | 20 lines — quick start + minimal layer notes; points only at `docs/ARCHITECTURE.md` and `feature_list.json` | 68 lines — startup rules, docs hierarchy, layer boundaries, conventions, **Definition of Done**, **Session Handoff** |
| `docs/ARCHITECTURE.md` | 114 lines — generic Electron layer reference, no project-specific flow                                      | 121 lines — adds **Import Flow**, **Content Retrieval Flow**, updated layer diagram, data layout                     |
| `docs/PRODUCT.md`      | 63 lines — base spec; lists features that are not yet implemented                                           | 60 lines — refocused on import / view / persist; explicit **Persistence** section                                    |
| `feature_list.json`    | 62 lines — 4 P01 features `pass`, 3 P02 features `not-started`, no per-feature evidence                     | 62 lines — all 7 features `pass` with `evidence` + `testedAt`                                                        |
| `session-handoff.md`   | **Missing**                                                                                                 | 52 lines — accomplishments, decisions, files modified, next steps                                                    |
| `src/`                 | P01 solution snapshot; `getContent` IPC, ImportPanel wiring, mount-time refresh missing                     | All P02 features wired through main / preload / renderer / services                                                  |

**Grade:** `starter/` is L03-light + L04-light; `solution/` demonstrates the full L03 + L04 split.

### What each workspace models pedagogically

|                          | `starter/`                                                              | `solution/`                                                                   |
| ------------------------ | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **Purpose**              | Surface what Session B has to rediscover                                | Show what a complete continuity surface looks like                            |
| **What it shows**        | An agent re-deriving context from `src/` and git log                    | An agent reading 5 files and starting work in minutes                         |
| **AGENTS.md style**      | Compact but underspecified — no docs hierarchy, no handoff link, no DoD | Routing entry — explicit pointers to ARCHITECTURE, PRODUCT, handoff           |
| **Continuity**           | None — Session B starts blind                                           | Per-session log naming what changed and why                                   |
| **Verification surface** | `feature_list.json` describes intent without evidence                   | Each feature has `evidence` + `testedAt`; cold-start agent can score the repo |

> Read `solution/` for the **canonical reference**. Run Session B against `starter/` to feel **what the missing handoff actually costs.**

### File-by-file strengths

| File                   | `starter/` strengths                                                         | `solution/` strengths                                                                                             |
| ---------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`            | Tiny — easy to read end to end; useful as a baseline for L04 split exercises | Routing layout matches L04 template; explicit Definition of Done + Session Handoff sections                       |
| `docs/ARCHITECTURE.md` | Reusable Electron reference; project-agnostic                                | Adds the **Import Flow** and **Content Retrieval Flow** Session B needs to keep working without re-reading `src/` |
| `docs/PRODUCT.md`      | Lists ambition (chunking, Q&A) for the long-running course arc               | Trims to features actually implemented at P02; lists persistence guarantees and UI layout                         |
| `feature_list.json`    | Honest baseline: 3 P02 features `not-started` at start of Session A          | `evidence` field on every feature provides cold-start traceability without reading `src/`                         |
| `session-handoff.md`   | Absent — Session B starts blind                                              | Names accomplishments, decisions made, files touched, next steps; doubles as L03 "where are we now" answer        |

### Cold-start rubric, scored

| Cold-start question  | `starter/` answer                              | `solution/` answer                                            |
| -------------------- | ---------------------------------------------- | ------------------------------------------------------------- |
| What is this system? | `AGENTS.md` (one sentence implied)             | `AGENTS.md` + `docs/PRODUCT.md`                               |
| How is it organized? | `docs/ARCHITECTURE.md` (generic)               | `docs/ARCHITECTURE.md` (project-specific flows)               |
| How do I run it?     | `AGENTS.md` → `npm install && npm run check`   | Same                                                          |
| How do I verify it?  | Implicit — `npm run check` only                | `AGENTS.md` "Definition of Done" + per-feature evidence       |
| Where are we now?    | `feature_list.json` (status only, no evidence) | `session-handoff.md` + `feature_list.json` evidence + git log |

> A cold-start `solution/` run answers all five questions in under 5 minutes. A cold-start `starter/` run typically requires re-reading `src/` to reconstruct **where are we now**, which is the failure the harness is designed to prevent.

### Suggested cross-pollination

| What to port                           | Direction                     | When                                                                                                              |
| -------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `solution/AGENTS.md` routing layout    | → `starter/AGENTS.md`         | Only after Session B has run on the current `starter/` — porting earlier erases the gap the experiment depends on |
| `solution/session-handoff.md` template | → reusable resource           | When a third session is added (P03+) — same template extends to N sessions                                        |
| Per-feature `evidence` field           | → `starter/feature_list.json` | Once Session A finishes — Session B then has commit hashes to anchor decisions to                                 |
