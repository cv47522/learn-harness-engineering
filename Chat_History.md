# Chat History

## 2026-05-07

---

**User:**

After finishing Lecture L01 & L02 in learn-harness-engineering/README.md, I'm following P01 to build my solutions as  
 learn-harness-engineering/projects/project-01/my_starter (no harness) &  
 learn-harness-engineering/projects/project-01/my_solution (has harness). Based on  
 learn-harness-engineering/projects/project-01/README.md (Update/Imrove it if needed) &  
 learn-harness-engineering/projects/project-01/task-prompt.md (Update/Imrove it if needed), finish required harness
files under project-01/my_solution since I don't know what're the minimal & effective harness contents to write.

---

**Claude Code (Opus4.7):**

I've explored the context. Here's what I found:

- my_solution/ currently has 5 files: AGENTS.md, codex-progress.md, feature_list.json, init.sh, .npmrc — the AGENTS.md
  is generic and missing the L02 "recipe shelf" essentials (project overview, tech stack, explicit verification  
  commands, hard rules).
- The reference solution/ has 8 harness files including CLAUDE.md, claude-progress.md, docs/ARCHITECTURE.md,  
  docs/PRODUCT.md.
- L02's rule of thumb: "around 100 lines is enough. If it doesn't fit, split into docs/."
- You already chose codex-progress.md (Codex-targeted) — so I'd skip CLAUDE.md.
- my_solution/ has no package.json/src/, so init.sh will fail until app code lands. We need to decide whether the  
  harness assumes the agent will build app code itself, or that you'll copy starter code in first.

☐ Harness scope

What scope should the my_solution harness be?

❯ 1. Truly minimal (root only)

- L02's rule of thumb: "around 100 lines is enough. If it doesn't fit, split into docs/."
- You already chose codex-progress.md (Codex-targeted) — so I'd skip CLAUDE.md.
- my_solution/ has no package.json/src/, so init.sh will fail until app code lands. We need to decide whether the
  harness assumes the agent will build app code itself, or that you'll copy starter code in first.

Before I propose anything, one question to shape the scope:

● User answered Claude's questions:
⎿ · What scope should the my_solution harness be? → I prefer Minimal + docs/ split but not sure if feature_list.json
would overlap docs/\*md or it doesn't matter. For this P01 project, which one is better? the
harness assumes the agent will build app code itself or I create a minimal package.json containing only name,
author, license, metadata?

● Both excellent questions. Here are my recommendations:

Q1: feature_list.json overlap with docs/\*.md

There's only modest overlap, but for P01 specifically, the 4 features are simple enough that feature_list.json  
 descriptions self-contain the spec. So:

- Add docs/ARCHITECTURE.md (Electron 4-layer rules — main / preload / renderer / services). This is orthogonal to  
  features and the highest-ROI addition: it prevents the agent from importing fs in the renderer, etc.
- Skip docs/PRODUCT.md for P01. Its content would just restate feature_list.json. Add it later (P02+) when feature  
  interactions get richer.

So my recommendation is Minimal + docs/ARCHITECTURE.md only — a slimmer variant of your "Minimal + docs/ split"  
 choice.

Q2: package.json strategy

Neither "agent builds from scratch" nor "metadata-only stub" is right for P01. The cleanest A/B comparison requires  
 both my_starter/ and my_solution/ to start from the same code base — only the harness files differ. Your my_starter/
already has the full starter/ copy (package.json, src/, vite.config, tsconfig). For consistency, my_solution/ should  
 too.

Concretely: cp -r starter/\* my_solution/ so package.json + src/ stubs are present, then layer the harness files on  
 top. init.sh then runs successfully out of the box, which is exactly what L02's "lifecycle subsystem" requires.

If you let the agent build package.json itself, you're testing TWO variables (harness vs none AND scaffolding vs  
 none), which muddies the experiment.

---

If you agree with both, the proposed scope is:

┌────────────────────────────────────┬────────────────────────────────────────────────────────────────────────────┐
│ File │ Status │  
 ├────────────────────────────────────┼────────────────────────────────────────────────────────────────────────────┤
│ AGENTS.md │ rewrite (~100 lines: overview, tech stack, layer rules link, verification │
│ │ commands, definition of done, end-of-session) │
├────────────────────────────────────┼────────────────────────────────────────────────────────────────────────────┤  
 │ feature_list.json │ keep, lightly enrich descriptions with verification hints │
├────────────────────────────────────┼────────────────────────────────────────────────────────────────────────────┤  
 │ codex-progress.md │ keep template, fill in starter Session 1 entry │
├────────────────────────────────────┼────────────────────────────────────────────────────────────────────────────┤  
 │ init.sh │ keep as-is │
├────────────────────────────────────┼────────────────────────────────────────────────────────────────────────────┤  
 │ .npmrc │ keep as-is │
├────────────────────────────────────┼────────────────────────────────────────────────────────────────────────────┤  
 │ docs/ARCHITECTURE.md │ new (~50 lines, hard layer boundaries) │
├────────────────────────────────────┼────────────────────────────────────────────────────────────────────────────┤  
 │ .npmrc │ keep as-is │
├────────────────────────────────────┼────────────────────────────────────────────────────────────────────────────┤
│ docs/ARCHITECTURE.md │ new (~50 lines, hard layer boundaries) │
├────────────────────────────────────┼────────────────────────────────────────────────────────────────────────────┤
│ package.json, src/, │ copy from starter/ │
│ vite.config.ts, tsconfig\* │ │
├────────────────────────────────────┼────────────────────────────────────────────────────────────────────────────┤
│ README.md (project root) │ update to clarify the my_starter / my_solution workflow │
├────────────────────────────────────┼────────────────────────────────────────────────────────────────────────────┤
│ task-prompt.md (project root) │ light edit — remove "in this empty folder" so it works whether the folder │
│ │ is seeded or not │
└────────────────────────────────────┴────────────────────────────────────────────────────────────────────────────┘

Confirm this shape and I'll draft the design doc, or push back on any choice that feels wrong?

---

**User:**

Context:

- `learn-harness-engineering/projects/project-01/starter/` & `learn-harness-engineering/projects/project-01/solution/` are created by others but I want to start from scratch to learn harness engineering step-by-step with minimal files first then incrementing later.
- I created `learn-harness-engineering/projects/project-01/my_starter/` from scratch with `learn-harness-engineering/projects/project-01/task-prompt.md`, but the App has some problems that I want to see if I can fix them by adding harness to `learn-harness-engineering/projects/project-01/my_solution`.
- I've copied codes from `learn-harness-engineering/projects/project-01/my_starter/` to `learn-harness-engineering/projects/project-01/my_solution`.

Tasks:

- Implement the proposed scope.

- Add answers to above questions to `learn-harness-engineering/projects/project-01/README.md` & explain why it isn't a good idea to also build `my_solution` from scratch with the same `task-prompt.md`.

- Improve & Note down the complete workflow in `learn-harness-engineering/projects/project-01/README.md`, e.g., first to create `my_starter` with `task-prompt.md`, then copy `my_starter` to `my_solution` plus adding some harness files then run `task-prompt.md` again to improve the APP (Not sure if the prompt should be modified for this purpose).

- Improve `task-prompt.md` if needed.

---

**Claude Code (Opus4.7):**

Done. Summary:

my_solution/ harness (5 files, ~70 line AGENTS.md per L02 guidance):

- AGENTS.md — rewritten with project purpose, startup workflow, tech stack, working rules, verification commands,  
  definition of done, end-of-session checklist
- docs/ARCHITECTURE.md — new; encodes the four-layer Electron rules (main / preload / renderer / services) + IPC  
  channel constants + data layout
- feature_list.json — added per-feature verification checklists (specific commands/observations for each of the 4  
  features)
- codex-progress.md — populated Session 1 with the seeded-from-my_starter context, stating verification is expected to
  fail at first because the inherited app is buggy
- init.sh, .npmrc — unchanged

project-01/README.md — rewritten:

- Directory guide updated to include my_starter/ and my_solution/
- Recommended workflow section: 5 numbered steps from creating my_starter → copying to my_solution → adding harness →
  re-running prompt
- "Should the prompt be modified for the second run?" — explicit No, with reasoning (single-variable experiment)
- "Why not build my_solution from scratch?" — two reasons: confounded variables + bug surface disappears
- Design choices Q&A — feature_list vs docs/PRODUCT.md overlap; package.json strategy
- Files inside my_solution/ table

project-01/task-prompt.md:

- Removed "in this empty folder" so the same prompt works for both empty (my_starter/) and seeded (my_solution/)  
  contexts
- Added a single line telling the agent to fix existing partial code rather than restart

Source code (package.json, src/, vite.config.ts, tsconfig\*) is already present under my_solution/ since you copied  
 from my_starter/, so ./init.sh should run on first invocation.
