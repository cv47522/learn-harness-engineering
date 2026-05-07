# Project 01: Baseline vs Minimal Harness

Compare how a weak harness (prompt only) and an explicit harness (rule files plus verification mechanisms) affect the completion rate of AI coding-agent tasks.

## Directory Guide

| Directory   | Meaning                                                                                                                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `starter/`  | **Starting point**: only a vague `task-prompt.md`, with no AGENTS.md and no feature_list.json. This is the "weak harness" version you give to the agent.                                      |
| `solution/` | **Reference implementation**: the same application code, but with complete harness files (AGENTS.md, feature_list.json, init.sh, claude-progress.md). This is the "explicit harness" version. |

## Recommended Workflow

The point of this project is to isolate the value of the harness. To do that cleanly, change one thing at a time.

```sh
# 1. Run the agent task once with starter (weak harness)
cd starter
npm install
# Give the contents of task-prompt.md as the prompt to Claude Code / Codex
# Ask the agent to complete: window startup, document list, QA panel, data directory
# Do not give the agent solution files during this run.

# 2. Run the same task with solution (explicit harness)
cd ../solution
npm install
# Ask the agent to read AGENTS.md, init.sh, feature_list.json, and claude-progress.md
# before touching code. The product code should already satisfy the same four features.

# 3. Add harness files to my_solution/ ONLY
#    - AGENTS.md            (routing layer; ~70 lines)
#    - docs/ARCHITECTURE.md (Electron 4-layer rules)
#    - feature_list.json    (state tracker for the 4 features)
#    - codex-progress.md    (session log)
#    - init.sh              (npm install + check + build)
# (See my_solution/AGENTS.md for the rules these files enforce.)

# 4. Re-run the SAME task-prompt.md inside my_solution/
cd my_solution
# Hand the agent the contents of ../task-prompt.md again.
# Tell the agent to read AGENTS.md first.
# Use the SAME prompt body as step 1 -- modifying it here would add
# a second variable and ruin the comparison.
cd ..

# 5. Compare
#    - Did the harness-equipped run actually repair the bugs from step 1?
#    - How many retries before npm run dev produced a clean window?
#    - Did the agent claim "done" before verification passed?
```

## Exact Task Contract

The starter prompt is intentionally vague (`starter/task-prompt.md` contains only
"Build an Electron app that can show documents and answer questions."). Use the
solution harness to make that vague request concrete:

| Feature             | Starter evidence to inspect                  | Solution evidence to compare              |
| ------------------- | -------------------------------------------- | ----------------------------------------- |
| Window launch       | `src/main/main.ts`, `src/preload/preload.ts` | `feature_list.json` item `window-launch`  |
| Document list panel | `src/renderer/components/DocumentList.tsx`   | `feature_list.json` item `document-list`  |
| Question panel      | `src/renderer/components/QuestionPanel.tsx`  | `feature_list.json` item `question-panel` |
| Data directory      | `src/services/persistence-service.ts`        | `feature_list.json` item `data-directory` |

This project is an experiment, not a normal "fill in the starter until it equals
solution" assignment. The learning outcome is the measured difference between a
prompt-only run and a run that starts from explicit repo rules and verification
artifacts.

## Features Covered

- Electron window starts successfully
- User Interface (UI) shows the document-list area
- UI shows the Q&A panel
- App creates and uses a local data directory

## Related Lectures

- [Lecture 01: Why Capable Agents Still Fail](../../docs/en/lectures/lecture-01-why-capable-agents-still-fail/index.md)
- [Lecture 02: What a Harness Actually Is](../../docs/en/lectures/lecture-02-what-a-harness-actually-is/index.md)
