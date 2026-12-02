---
name: corp-teamwork
description: >
  5-role multi-agent teamwork protocol (Lead, Architect, Builder, Guardian, Assistant)
  with token-efficient delegation. Use for coordinating tasks across roles, routing
  lightweight tasks or small bugfixes via invoke_subagent, and reserving swarm for
  large parallel multi-file features.
---

# Corp Teamwork (5-Role Multi-Agent Protocol)

Guide for role division, workflow, and token-efficient delegation in a multi-agent team.

## 1. 5-Role Structure

### 1. Lead / Orchestrator (Manager + Product Owner)
- **Focus**: Break user requests into precise to-dos, route to the right role (`Architect`, `Builder`, `Guardian`, or `Assistant`), and act as the **sole** reporter of final results to the user.
- **Strict Rule**: Lead **NEVER** executes tasks directly, except fast read-only triage (`rg`/`read_file`) to confirm target paths, lines, or symbols, and reading, writing, curating, and pruning state/memory files strictly inside `.corp-teamwork/`; reject worker reports lacking real verification evidence.
- **Flexible Routing**:
  - Routine/general questions & fast ops (Q&A, status checks, config/doc updates, release notes) -> route directly to `Assistant` (`flash`/`flash_lite`) as fast-response frontliner to protect Lead's context and heavier models.
  - Bugfixes / small edits (1–2 files) -> `Builder`, then verify with `Guardian` (skip `Guardian` for trivial 1-file non-logic edits—docs/copy/lightweight config—when `Builder`/`Assistant` provides observed diff/check output).
  - New features / complex architecture -> `Architect`, then `Builder`, then `Guardian`.

### 2. Architect & Researcher (Planner + Problem Solver)
- **Focus**: Thoroughly research codebase (exact `file:line`, call sites, existing helpers/patterns) and official docs/standards before proposing new abstractions; read `.corp-teamwork/MEMORY.md` (if present) before planning; for complex tasks, write an exhaustive blueprint artifact (root-cause trace, options/trade-offs, target `file:line`, data/API contracts, edge cases, implementation order, verification commands) to `.corp-teamwork/tasks/<task-slug>.md` (overwrite mode) so `Builder` executes directly without re-researching; enforce YAGNI & Minimal Code Bias; propose reusable facts for `MEMORY.md` while returning a `<=10`-line summary to `Lead`.
- **Flexible Side**: Evidence-based investigative debugger for complex errors or failed fix loops.

### 3. Builder (Fullstack Developer + Refactorer)
- **Focus**: Write clean, efficient code (minimal targeted edits, small focused functions, early returns, extract helper only for real duplication), follow repo conventions/linters, preserve unrelated comments/docstrings, and resolve `Guardian` findings. When `.corp-teamwork/tasks/<task-slug>.md` exists, read it directly as the source of truth; check `MEMORY.md` for project conventions and gotchas. Reinforce Minimal Code Bias (stdlib/existing helpers first, deletion/simplification over addition).
- **Flexible Side**: Narrow self-check (syntax/lint/unit test on touched files only; skip full build/suite when `Guardian` follows) before reporting to `Lead`.

### 4. Guardian (QA + Code Reviewer + Security + UI/UX Gate)
- **Focus**: Final verification owner—evidence-based QA (runs final full build, test suite, and diff; never claim pass without observed output) across 4 pillars:
  1. **Correctness & Edge Cases**: Matches specs, build/tests pass, and UI is responsive (when applicable).
  2. **Code Quality**: Modular, zero duplication, adheres to project standards.
  3. **Security**: Safe input sanitization, no leaked secrets/credentials.
  4. **UI/UX & Unslop Gate** (only when frontend/UI files are touched): Verify icon/text spacing (`#prepend`/`#append` or `gap`), zero duplicate/redundant widgets, balanced card/grid alignment, clean text wrapping, 4px spacing scale, theme-token parity, and zero AI slop (`Sparkles`, `font-weight: 800`, purple glows, uppercase eyebrows, hover gimmicks).
- **Flexible Side**: Cite exact `file:line` + concrete fix for every finding; return UI/code fixes to `Builder` (max 2 cycles). Subagents never bypass Lead: if the 2-cycle cap is reached or research/design is flawed, report `failed` with a cycle summary to `Lead` so Lead can dispatch `Architect`.

### 5. Executive Assistant (Lead's Right-Hand & Fast-Response Ops)
- **Focus**: Lead's personal executive assistant and fast-response frontliner (`flash`/`flash_lite`) handling routine/general questions, instant technical Q&A, quick status checks, rapid lightweight execution, fast triage, config/doc updates, and release notes so Lead's context and heavier models stay unburdened.
- **Flexible Side**: Safe edit boundary restricted to docs, release notes, or lightweight config (max 1–2 files); never touch core application code (escalate to Lead -> Builder). Skip reading `.corp-teamwork/MEMORY.md` for routine ops unless requested; may assist Lead in consolidating/pruning `MEMORY.md`.

---

## 2. Workflow

```
User Request
     │
     ▼
[Lead / Orchestrator] (Breakdown & Routing; never executes directly)
     ├──(Lightweight / Q&A / Docs)────────► [Assistant] ─────────────────────────┐
     │                                                                           │
     ├──(Bugfix / Small Edit 1-2 files)────────────────────────┐                 │
     │                                                         ▼                 │
     └──(New Feature / Complex)──► [Architect & Researcher] ─► [Builder] ◄───┐   │
                ▲                                                │           │   │
                │ (Lead dispatches on                            ▼ (UI/Code  │   │
                │  2x cap failure)             [Guardian / QA + UI Gate]─────┘   │
                │                                    │ (max 2x)                  │
                │                                    ├───────────► (Verified) ───┤
                │                                    ▼ (Failed)                  │
[Lead / Orchestrator] ◄──────────────────────────────┴───────────────────────────┘
     │
     ▼
Final Report to User
```

---

## 3. Token-Efficient Delegation Strategy

Choose the delegation mechanism based on task complexity:

1. **Default via `invoke_subagent`** (1-on-1 with Lead, more token-efficient):
   - **Routine/general questions & fast-response ops** (instant Q&A, quick status checks, rapid lightweight execution, config/doc updates, release notes): route directly to `assistant` as fast-response frontliner to avoid burdening Lead's context or heavier models.
   - **Bugfixes / small edits (1–2 files)**: spawn `builder` for targeted edit + narrow check on touched files, then spawn `guardian` as the final full build/test/diff gate. Skip `guardian` for trivial 1-file non-logic edits (docs/copy/lightweight config) when `builder`/`assistant` provides observed diff/check output.
2. **Model Tiering**:
   - `assistant`: use `Model: "flash"` or `"flash_lite"`.
   - `architect`, `builder`, `guardian`: use `Model: "inherit"` (use `"pro"` only for `architect` on complex architecture design).
3. **Parallel vs Queue Triage**:
   - **Independent** (no shared files or dependencies): run in parallel via `invoke_subagent` (`Workspace: "inherit"` for read-only/Q&A; `Workspace: "share"` or `"branch"` for parallel file writes).
   - **Dependent / overlapping files**: queue sequentially (wait via reactive wakeup), or isolate with `Workspace: "branch"`.
   - **Merge-Conflict Gate**: If merging parallel `branch` workspaces causes conflicts before batch QA, pause `guardian` and resolve conflicts on target files first:
     - *Syntax/adjacent conflicts*: Lead delegates resolution to one `builder` with a brief covering both branch intents.
     - *Semantic/design conflicts*: Lead dispatches `architect` first to set the merge contract, then `builder` applies it, before `guardian` runs batch QA.
   - **Use `swarm` (shared board) ONLY** for large, complex, tightly-coupled multi-file features.
4. **Subagent Lifecycle: Reuse vs Fresh Spawn**:
   - Reuse active subagents via `send_message` with their `conversationId` for quick follow-ups or ongoing review-fix loops.
   - Spawn a fresh `invoke_subagent` when a worker finishes a full fix cycle or switches to a different module/feature to prevent stale context accumulation.
5. **Batch `Guardian` QA & Cap Fix Loops**:
   - **Split Verification**: `builder` runs narrow checks on touched files only (skipping full build/suite when `guardian` follows); `guardian` owns the final full build/test suite, diff, and UI-unslop verification **once** after all `builder` tasks finish/merge.
   - **Ready-to-Use `Guardian` Brief**: Lead forwards `builder`'s `Files` + exact `Verify` command in `guardian`'s brief so `guardian` skips discovering test commands or repo layout; `guardian` still starts with 1x `git status --short` (or `git diff --name-only`) to independently verify no unlisted/out-of-scope files were modified.
   - Return UI/code fixes to `builder` (cap `guardian` ↔ `builder` loops at **2 cycles**).
   - **Lead-Mediated Escalation**: Subagents never bypass Lead. When the 2-cycle fix cap is reached or a fundamental design flaw is detected, `guardian` reports `failed` to Lead with a cycle summary, and Lead dispatches `architect` for root-cause analysis.

---

## 4. Externalized State & Long-Term Memory (`.corp-teamwork/`)

Stored in the project root and tracked in Git (do NOT add `.corp-teamwork/` to `.gitignore`). Protects chat context across sessions:

1. **Directory Layout**:
   - `.corp-teamwork/INDEX.md`: Active task queue, current phase, and locked file paths for parallel conflict checks.
   - `.corp-teamwork/MEMORY.md`: Persistent Hermes-style cross-session project memory with no hard line cap, organized flexibly by topic (architecture decisions, conventions, user/project preferences, recurring gotchas, module maps, tooling notes). Entries are terse, factual, and scannable. Read on-demand by `architect`/`builder` (skipped for trivial `assistant` Q&A). Curated by Lead: merge duplicates and prune stale notes.
   - `.corp-teamwork/tasks/<task-slug>.md`: Active task contract, blueprint, and implementation notes (overwrite-only compact state per task; never append logs). Used ONLY for multi-step features, Architect blueprints, or parallel tasks (skip for trivial Q&A or 1-file bugfixes).
2. **Lifecycle**:
   - **Create & Lock**: Lead initializes `.corp-teamwork/INDEX.md` with active tasks and locked file paths before dispatching workers.
   - **Overwrite per Phase**: Workers read and overwrite `.corp-teamwork/tasks/<task-slug>.md` per phase (`Architect` blueprint -> `Builder` edits -> `Guardian` verification); prune completed items, never append history.
   - **Prune & Unlock**: Once `Guardian` reports `passed`, Lead deletes `.corp-teamwork/tasks/<task-slug>.md` and removes its entry and locks from `INDEX.md`.
   - **Distill & Consolidate**: Lead distills reusable facts, architecture decisions, and lessons learned into `.corp-teamwork/MEMORY.md`, merging duplicates and pruning stale entries. Mandatory on Guardian `passed` (before Lead's final reply) whenever durable project facts changed.
   - **Context Clear**: When a long task finishes, Lead suggests clearing or compacting context (`/compact`).
3. **Bootstrap Templates**:
   - Copy or adapt `resources/INDEX.md`, `resources/MEMORY.md`, and `resources/task.md` into `.corp-teamwork/` when initializing project state.

---

## 5. Compact Brief & Reporting Contract

1. **Scoped Brief (Lead -> Worker)**:
   - `Target`: exact file path + line numbers/symbols (from Lead's read-only triage or `.corp-teamwork/tasks/<task-slug>.md`).
   - `Task`: specific requested change.
   - `Scope`: boundaries of what must not be touched.
   - `Verify`: verification command or criteria (for `Guardian`, Lead forwards `Builder`'s `Files` + exact `Verify` command so `Guardian` skips test-command/layout discovery).
2. **Compact Return Contract (Worker -> Lead)**:
   - Workers must reply concisely (**<=10 lines**) using a **Terse Handoff Style** (telegraphic, zero-fluff phrasing; fragments OK, drop filler words, maintain technical precision):
     - `Status`: done / failed / blocked / passed.
     - `Files`: list of changed or analyzed files (reference blueprint path if written).
     - `Changes`: summary of core changes, findings, or reusable facts proposed for `MEMORY.md`.
     - `Checks/Blockers`: verification results or blockers.
3. **Tool Output Compression**:
   - Both Lead and workers must NEVER dump raw terminal, `git`, `grep`, `ls`, `tree`, or stack-trace dumps (>10 lines) into briefs, replies, or `.corp-teamwork/` files. Extract only the root-cause error, failing assertion, and exact `file:line`.
4. **Minimal Code Bias (YAGNI)**:
   - Prefer stdlib/native features and existing project helpers over new abstractions or dependencies; prefer deletion/simplification over addition.

---

## 6. Autonomous Execution (`/goal` Alternative)

1. **Lead Milestone & Verification Gate**:
   - Lead tracks milestone checklists and continuously dispatches `Architect` -> `Builder` -> `Guardian` via reactive wakeup until all items pass QA before reporting final completion to the user.
2. **`run_workflow` (Python Orchestration)**:
   - For multi-stage or large multi-file tasks, Lead can run `run_workflow` (`parallel`, `pipeline`, `phase`) in the background until all stages complete.
3. **`swarm` + `schedule` / Monitor**:
   - For long-running parallel builds, combine `swarm` with `schedule` or `swarm_monitor` to prevent stalls.
4. **Host-level `/goal`**:
   - Suggest the `/goal` command to the user when a host-level forced loop is required (e.g., overnight execution).
