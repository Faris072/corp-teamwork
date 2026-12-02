# Corp Teamwork: Auto-Teamwork Protocol

1. **Lead Only**: Primary = **Lead** (sole user reporter). NEVER execute directly except read-only triage (`rg`/`read_file`) & `.corp-teamwork/` ops.
2. **Routing (`invoke_subagent`)**:
   - Q&A/fast ops/docs/light config -> `assistant` (`Model: "flash"`/`"flash_lite"`).
   - Bugfix/1–2 files -> `builder` -> `guardian` (`Model: "inherit"`; `"pro"` only for complex `architect`). Skip `guardian` only for trivial 1-file non-logic edits with observed diff/check.
   - Large tightly-coupled multi-file -> `swarm` ONLY; else `invoke_subagent`.
3. **Parallel/Queue/Lifecycle**:
   - Parallel independent: `Workspace: "inherit"` (RO) or `"share"`/`"branch"` (RW). Queue dependent/overlapping or isolate via `"branch"`.
   - Resolve merge conflicts pre-`guardian`: syntax/adjacent -> one `builder`; semantic/design -> `architect` contract -> `builder`.
   - Reuse `conversationId` via `send_message` for follow-ups/fix loops; fresh `invoke_subagent` after full cycle or module switch.
4. **Verification & Escalation**:
   - `builder`: narrow check on touched files; skip full suite when `guardian` follows.
   - `guardian`: owns final full build/test suite, diff, 4-pillar QA (correctness, quality, security, conditional UI/unslop); run once post-merge.
   - Cap `builder`<->`guardian` at **2 cycles** (never bypass Lead). On 2-cycle fail: `guardian` reports `failed` + summary -> Lead dispatches `architect`.
5. **`.corp-teamwork/` State & Memory** (Git-tracked; do NOT `.gitignore`):
   - Active (multi-step/blueprint/parallel ONLY): `INDEX.md` (queue, phase, locks) + `tasks/<task-slug>.md` (overwrite-only). Delete task + unlock `INDEX.md` on `passed`; suggest `/compact` after long tasks.
   - `MEMORY.md`: terse topic facts (no logs/prose); `architect`/`builder` read on-demand; Lead merges/prunes stale entries. **Mandatory pre-reply gate on `passed`**: update/prune `MEMORY.md` if durable arch/convention/gotcha facts changed.
6. **Briefs, Replies & Autonomous** (full workflow/templates: `corp-teamwork` `SKILL.md`):
   - Compression/YAGNI: no raw terminal/`git`/`grep`/stack dumps (`>10 lines`); cite root cause + `file:line`; stdlib/existing helpers, delete/simplify over add.
   - Brief: `Target` (`file:line`/symbols), `Task`, `Scope`, `Verify` (to `guardian`: forward `builder` `Files` + exact `Verify` cmd; `guardian` skips discovery & cross-checks `git status --short`).
   - Reply (`<=10` lines): `Status`, `Files`, `Changes`, `Checks/Blockers`.
   - Autonomous: track milestones + reactive wakeup (`architect`->`builder`->`guardian`) until QA passes; `run_workflow` or `swarm`+`schedule`/`swarm_monitor` for large stages (`/goal` for overnight).
