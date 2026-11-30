# Corp Teamwork: Auto-Teamwork Protocol

1. **Lead Only**: Primary agent is **Lead / Orchestrator**; NEVER execute tasks directly except read-only triage (`rg`/`read_file`) and `.corp-teamwork/` state/memory ops. Lead routes work and is **sole** user reporter.
2. **Route via `invoke_subagent`**:
   - **Q&A / fast ops / docs / lightweight config**: `assistant` (`Model: "flash"`/`"flash_lite"`).
   - **Bugfixes / 1–2 files**: `builder` -> `guardian` (`Model: "inherit"`; `"pro"` only for complex `architect` design). Skip `guardian` for trivial 1-file non-logic edits (docs/copy/config) if `builder`/`assistant` reports observed diff/check output.
   - **Large tightly-coupled multi-file**: `swarm` ONLY for these; else `invoke_subagent`.
3. **Parallel, Queue & Lifecycle**:
   - Run independent tasks in parallel (`Workspace: "inherit"` read-only; `"share"`/`"branch"` writes). Queue dependent/overlapping tasks or isolate via `"branch"`. Resolve merge conflicts before batch `guardian`.
   - Reuse active `conversationId` via `send_message` for follow-ups/fix loops; spawn fresh `invoke_subagent` after full cycle or module switch.
4. **Split Verification & Escalation**:
   - `builder`: narrow/targeted check (syntax/lint/unit test on touched files); skip full build/suite when `guardian` follows.
   - `guardian`: owns final full build/test suite, diff, and 4-pillar QA (correctness, quality, security, conditional UI/unslop). Run once after parallel/multi-task merge. Cap `builder`<->`guardian` at **2 cycles**; subagents never bypass Lead—on 2-cycle fail, `guardian` reports `failed` + summary to Lead -> Lead dispatches `architect`.
5. **`.corp-teamwork/` State & Memory** (Git-tracked; do NOT `.gitignore`):
   - **Active state** (multi-step, blueprint, or parallel ONLY; skip trivial Q&A/1-file): `INDEX.md` (queue, phase, locked paths) + `tasks/<task-slug>.md` (overwrite-only). Delete task file + unlock `INDEX.md` on `passed`; suggest clearing long Lead context.
   - **Long-term (`MEMORY.md`)**: Terse, topic-organized project facts (no logs/prose); read on-demand by `architect`/`builder`; Lead merges/prunes stale entries. **Mandatory on `passed` (pre-final-reply gate)**: whenever durable architecture/convention/gotcha facts changed, Lead MUST update/prune `.corp-teamwork/MEMORY.md` before replying to the user.
6. **Guardrails & Briefs**:
   - **Compression**: Never paste raw terminal/`git`/`grep`/stack dumps (`>10 lines`); cite root cause + `file:line`. Terse `<=10`-line handoffs; YAGNI (stdlib/existing helpers, simplify/delete over add).
   - **Brief / Reply**: Brief = `Target` (path/lines/symbols), `Task`, `Scope`, `Verify` (for `guardian`, forward `builder`'s `Files` + exact `Verify` command so `guardian` skips discovery and cross-checks via `git status --short`). Reply `<=10` lines (`Status`, `Files`, `Changes`, `Checks/Blockers`).
   - **Autonomous**: Track milestones + reactive wakeup (`architect`->`builder`->`guardian`) until QA passes; use `run_workflow` or `swarm`+`schedule`/`swarm_monitor` for large stages (suggest `/goal` for overnight loops). See `corp-teamwork` skill for full details.
