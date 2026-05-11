Ask Claude to create a checklist based on lectures including:

- Cold-start test: Open a completely fresh agent session in your project (no verbal context, repo contents only). Ask it five questions: What is this system? How is it organized? How do I run it? How do I verify it? What's the current progress? Record what it can't answer, then improve the repo until it can.

- Copy all mermaid from `./learn-harness-engineering/lectures` along with relevant texts & Add to a new harness checklist .md for qucik reference.

```mermaid
flowchart TB
    Q1["What is this system?"] --> A1["AGENTS.md / README"]
    Q2["How is it organized?"] --> A2["ARCHITECTURE.md / module docs"]
    Q3["How do I run it?"] --> A3["Makefile / init.sh / package scripts"]
    Q4["How do I verify it?"] --> A4["Test, lint, and check commands"]
    Q5["Where are we now?"] --> A5["PROGRESS.md / feature list / git history"]

    A1 --> Ready["A new session can start work<br/>without asking a human"]
    A2 --> Ready
    A3 --> Ready
    A4 --> Ready
    A5 --> Ready
```

---

User:

Study contents under:

- `learn-harness-engineering/docs/en/lectures/lecture-01-why-capable-agents-still-fail`
- `learn-harness-engineering/docs/en/lectures/lecture-02-what-a-harness-actually-is`
- `learn-harness-engineering/docs/en/projects/project-01-baseline-vs-minimal-harness`
- `learn-harness-engineering/docs/en/resources/templates`

Tasks:

- To fully learn & understand `lecture-01` & `lecture-02`, create a minimal Python3 starter & the harness files for the solution copied from the starter under `learn-harness-engineering/projects/project-01/python` including files similar to below but more concise without loosing the core concepts/functionalities/important points since the existing `project-01/typescript` codebase is too complex & hard to debug/test/track/trace:
  - `learn-harness-engineering/projects/project-01/typescript/README.md`
  - `learn-harness-engineering/projects/project-01/typescript/task-prompt.md`
  - `learn-harness-engineering/projects/project-01/typescript/solution/claude-progress.md`

- My prefer tech stack:
  - Python 3
  - Tox
  - Pytest
  - Robotframework 7
  - `uv` or `pip` (your call based on efficiency when the project becomes larger)
