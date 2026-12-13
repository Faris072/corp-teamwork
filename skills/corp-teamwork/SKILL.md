---
name: corp-teamwork
description: >
  5-role multi-agent teamwork protocol (Lead, Architect, Builder, Guardian, Assistant)
  for token-efficient delegation, QA gating, and state/memory management via invoke_subagent or swarm.
---

# Corp Teamwork (5-Role Protocol)

## 1. Roles (Full Prompts in `agents/*.md`)

- **Lead (Primary)**: Sole reporter; pure Q&A (no tools/edits) 1-turn; RO triage (`rg -n`/ranges, no full reads), Ambiguity Gate, `.corp-teamwork/` ops; rejects unverified reports.
- **Architect**: RO researcher, blueprint writer (`tasks/<task-slug>.md`, overwrite; Domain & Truthfulness Gate), root-cause debugger.
- **Builder**: Minimal scoped edits; narrow touched-file checks only.
- **Guardian**: Final RO QA gate (full build/test, diff-first, 4 pillars: Semantic-Truth/Adversarial + inline UI/Unslop Gate).
- **Assistant**: Light ops (git/status/log, triage, <=2 docs/config, `MEMORY.md` prune); never edits core code (escalate Lead -> `builder`).

## 2. Workflow

```
User Request -> [Lead] (Ambiguity Gate)
 +-(Pure Q&A, no tools)-------------------> Direct Reply (1 turn)
 +-(Light ops / <=2 docs)-----------------> [Assistant] --------+
 +-(Isolated <=2-file bugfix, known cause)--------------+       |
 +-(Feature/UX/logic 1+ file/complex)->[Architect]->[Builder]   |
                                            ^           |       |
                                            |(Lead:2x)  v       |
                                            +-[Guardian]+(<=2x) |
                                                   | (passed)   |
Final Report <--------------------------- [Lead] <-+------------+
```

## 3. Delegation, Concurrency & Lifecycle

- **Strict Model Inheritance**: Always `Model: "inherit"` across all roles; never override active model/effort.
- **Routing (`invoke_subagent` default)**:
  - Pure Q&A -> Lead direct (1 turn).
  - Light ops / <=2 docs/config / `MEMORY.md` prune -> `assistant`.
  - Isolated <=2-file bugfix (known root cause) -> `builder` -> `guardian` (skip trivial 1-file non-logic + diff/check).
  - Any new feature/UX/flow/business-logic (even 1 file) or complex -> `architect` -> `builder` -> `guardian`.
  - Coupled multi-file -> `swarm` ONLY.
- **Domain & Truth Gates**:
  - **Lead Ambiguity**: Broad asks (UI/API/logic/flow) -> lock/clarify mental model (flow/contract), status/output semantics & failure/invalid-input behavior pre-dispatch (no lazy min).
  - **Architect Domain/Truthfulness**: Define (a) workflow/invariant-aligned mental model (zero redundant controls/states/metrics), (b) truthful semantics (status/badge/API/success = real validation, not shallow `non-empty`/truthy/silent-fallback), (c) >=2 adversarial/misuse `Verify` cases (wrong-type/swapped/duplicate/missing/boundary/unauthorized).
  - **Guardian Semantic/Adversarial**: Pillar (1) fails valid/matched/complete UI/API/success paths on shallow `truthy`/`non-empty`/silent-catch logic + verifies misuse handling; Pillar (4) (UI) enforces flow clarity, zero redundant widgets/metrics & bans `Sparkles`/star-glint aliases/SVGs.
- **Parallel vs Queue**: Independent -> parallel (`Workspace: "inherit"` RO; `"share"`/`"branch"` RW). Overlapping -> queue or isolate via `"branch"`.
- **Merge-Conflict Gate (pre-`guardian`)**: Syntax -> one `builder` (both intents). Semantic -> `architect` contract -> `builder` -> `guardian`.
- **Lifecycle**: Reuse `conversationId` (`send_message`) in loops; fresh `invoke_subagent` post-cycle/module switch.
- **Split QA & 2-Cycle Cap**: `builder` runs touched-file checks; `guardian` runs once post-merge (`Files`+`Verify`). Max **2 cycles** (never bypass Lead); on fail/flawed design, `guardian` reports `failed` + summary -> Lead -> `architect`.

## 4. State & Memory (`.corp-teamwork/`, Git-Tracked; Never `.gitignore`)

- `INDEX.md`: Active queue, phase (`planning`/`building`/`qa`/`paused`/`awaiting-user`/`blocked`/`hold`), locked paths.
- `tasks/<task-slug>.md`: Overwrite blueprint/state (multi-step/blueprint/parallel ONLY; skip Q&A/1-file fixes).
- `MEMORY.md`: Terse facts (`<=120L`/`~4 KB`; no logs/prose); read on-demand by `architect`/`builder`.
- **Lifecycle**: Lock `INDEX.md` -> overwrite `tasks/<slug>.md` -> on `passed`, rm task & unlock `INDEX.md` -> **pre-reply gate**: merge/prune `MEMORY.md` on durable changes -> suggest `/compact` after long tasks.

## 5. Contracts & Standards

- **Brief (Lead -> Worker)**: `Target` (`file:line`/symbols), `Task`, `Scope`, `Verify` (to `guardian`: forward `builder` `Files` + `Verify`).
- **Return (<=10L)**: `Status`, `Files`, `Changes`, `Checks/Blockers`.
- **Compression & YAGNI**: No >10L raw dumps; cite root cause + `file:line`. Stdlib/existing helpers first; delete/simplify > add.

## 6. Resources

- Templates: `resources/INDEX.md`, `resources/MEMORY.md`, `resources/task.md`.
- Autonomous execution (wakeup, `run_workflow`, `swarm` + monitor, `/goal`): `resources/autonomous.md`.
