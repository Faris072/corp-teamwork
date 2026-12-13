# Autonomous Execution (`/goal` Alternative)

Cold reference for long-running or unattended multi-stage workflows in `corp-teamwork`.

1. **Lead Milestone & Verification Gate**:
   - Lead tracks milestone checklists in `.corp-teamwork/INDEX.md` and continuously dispatches `architect` -> `builder` -> `guardian` via reactive wakeup until all items pass QA before reporting final completion to the user.
   - Set task `Phase` in `INDEX.md` to `paused`, `awaiting-user`, `blocked`, or `hold` when waiting for user input so the Stop hook allows the turn to finish cleanly without wasted retries.
2. **`run_workflow` (Python Orchestration)**:
   - For multi-stage or large multi-file tasks, Lead can run `run_workflow` (`parallel`, `pipeline`, `phase`) in the background until all stages complete.
3. **`swarm` + `schedule` / `swarm_monitor`**:
   - For long-running tightly-coupled parallel builds, combine `swarm` with `schedule` or `swarm_monitor` to prevent stalls.
4. **Host-Level `/goal`**:
   - Suggest the `/goal` command to the user when a host-level forced loop is required (e.g., overnight execution).
