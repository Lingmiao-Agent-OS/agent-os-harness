# execution modes

**Load trigger:** Read before nontrivial mode selection, light/strict planning, parallel or SDD; direct only for unusual DAG/commit handling.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

| Risk | Evidence-based indicators | Default procedure | Minimum gate |
| --- | --- | --- | --- |
| Low | One reversible boundary, no schema/API/auth/security/data/concurrency change, known seam and small owned scope | `direct` | Task brief, focused check, applicable package checks, commit |
| Medium | Several files or one new behavior/dependency, bounded cross-module effect, rollback is clear | `light-plan` | Short implementation memo, file/interface map, TDD, applicable checks, commit |
| High | Migration, auth/permissions, privacy, public contract, concurrency, destructive or hard-to-recover change, unknown boundary, or high blast radius | `strict-plan` | Boundary and recovery plan, explicit matrix, review gate, current-candidate evidence |
| Independent ready set | Ready tasks have disjoint ownership, no dependency edge, no shared mutable path or resource, and real isolation is available | `parallel` overlay | Agent conflict review, deterministic candidate check, isolated workspaces, coordinator integration |
| Complex or explicit delegation | Multiple tasks need fresh contexts and task-level review, or the user requests SDD | `SDD` overlay | Strict-plan-quality packet, fresh implementer and reviewer, bounded fix loop, final integration review |

`parallel` and `SDD` are execution overlays. They do not lower the task's
risk gate. A strict-risk task may use SDD. Parallel work is forbidden when
agents would share a file, migration, lockfile, fixture, generated artifact,
public contract, or mutable environment.

When the user does not choose a mode, infer the procedure from boundary count, failure cost, reversibility, uncertainty, dependency depth, test seam quality, and host capabilities. Do not use elapsed days or token count as fixed gates. A stricter user request is allowed; a looser procedure cannot bypass risk controls. `parallel` requires real file and external-resource isolation; otherwise fall back to serial execution. `SDD` is selected when fresh contexts and independent task review reduce risk or when explicitly requested.

---

The DAG may use its planning vocabulary (`native`, `parallel`, `delegated`, or
`human-gated`) for `executionMode`. Keep that value and record the selected
implementation procedure (`direct`, `light-plan`, `strict-plan`, `parallel`, or
`SDD`) in the checkpoint and task result details. Do not rewrite a DAG mode just
to fit this skill's procedure names.

## Mode procedures

### Direct mode

Use only for a low-risk, self-contained ready task.

- Read the task and acceptance evidence and identify the smallest change.
- For behavior code or a bug fix, write one focused failing test first, run it,
  and confirm the failure is caused by the missing behavior. Configuration,
  generated output, and explicitly throwaway prototypes may use a documented
  check instead.
- Implement the minimum change that satisfies the task. Preserve existing
  interfaces and module direction. Do not refactor unrelated code.
- Run the focused test and the checks that cover the changed boundary. Run a
  broader suite only when the change crosses a package, public contract,
  shared fixture, schema, permission, migration, or integration boundary.
  Record skipped checks and the downstream stage that will run them.
- Inspect `git diff --check` and the changed paths. A serial Build Agent is the
  coordinator and may update the exact task node; a delegated worker must not
  update the DAG or shared checkpoint. Re-read the DAG after the coordinator
  records evidence and before committing. A checkbox-based
  DAG changes its exact source line from unchecked to checked. A field-based
  native DAG changes its task status to `PASS` and attaches the evidence
  reference. In either form, update only the completed node and leave formal
  Plane / Agent-OS status to its owner. If repository policy keeps the DAG in a
  separate commit, link that metadata commit to the implementation revision so
  local progress cannot drift.

### Light-plan mode

Use for a medium-risk task that crosses several files but remains one
capability.

Before editing, write a short implementation memo in the session checkpoint or
an existing project planning location. It may contain prose and an ordered list
of files, interfaces, tests, commands, and rollback steps. It must link to the
Feature Spec and the task IDs, and it must not contain tracked checkboxes,
replacement status, or a second dependency graph.

Then execute each memo step with the TDD cycle, keeping the task's acceptance
reference visible. After each meaningful boundary, update the checkpoint with
changed paths and evidence. If the memo reveals a behavior or architectural
decision missing from the Feature Spec, stop implementation and route the
artifact update before continuing. Do not absorb the new scope silently.

### Strict-plan mode

Use for high-risk work and whenever the task changes an API, schema, identity,
permission, privacy, concurrency, migration, or cross-module contract.

Create a strict implementation memo before coding. Link it to the Feature Spec,
Tasks DAG, architecture and ADRs. Include

- the behavior and acceptance IDs being implemented
- the owned boundary and prohibited cross-boundary edits
- file and interface ownership, dependency direction, and data flow
- test matrix for happy, empty, invalid, permission, retry/conflict, and
  migration or rollback cases that apply
- migration and rollback or recovery procedure
- observability and documentation impact
- reviewer focus and commands with expected evidence

Resolve an open question that would alter behavior, the chosen architecture,
or task decomposition before coding. Use `dev-refine`, `dev-spec`, or the
owning ADR for that decision. A strict memo can be stored as an untracked
checkpoint artifact or in the repository's existing planning convention. It
must never become a second task authority. Execute the task with TDD, a scoped
review, and all commands in the memo. Do not mark the task done while a strict
check is unverified or blocked.

### Parallel mode

Use only when the preflight proves an independent ready set and the host can
provide genuinely isolated workspaces. Worktree or branch isolation alone does
not prove external-resource isolation; unknown shared resources force serial
execution. The coordinator keeps the authoritative DAG and assigns each worker
an Implementation Packet containing project/worktree, Feature and Spec digest,
TaskRef/dependsOn/ACs, risk and procedure, baseline HEAD, owned and prohibited
paths, interfaces, resources, test seams, verification commands, and report path.
The packet must be sufficient without the coordinator's chat history.

Workers must use isolated worktrees or an equivalent isolated branch. They must
not edit the Tasks DAG, Feature Spec, shared checkpoint, lockfile, shared
fixtures, generated aggregate files, or another worker's paths. Each worker
runs the applicable TDD loop, scoped checks, and conflict self-check, commits
from the assigned baseline, and reports actual changed paths, base/head,
commands, evidence, assumptions, blockers, and interface deviations.

Before integration, the coordinator compares declared and actual paths,
interfaces, and resources, confirms each worker started from the current
integration tip or was safely rebased, and records a conflict-scan result.
Only the coordinator merges into the integration branch, regenerates evidence
against the resulting candidate SHA, updates task nodes and the checkpoint,
and cleans up worker worktrees after retaining review pointers. A failed
integration returns to the affected worker or becomes a sequential task.
Recompute the ready frontier after each merge because one completed node can
unlock a new node. Parallel mode never creates a second task board and never
permits independent agents to claim the same task.

### SDD mode

Use for a complex sequence or when the user explicitly asks for
subagent-driven development. Keep the existing Tasks DAG as the sole task
ledger. Use `.aib-runtime/checkpoint.json` only for the current task, canonical
DAG path and digest, source revision, worker identity, base/head range and
evidence/review pointers. Do not create an SDD progress ledger or copy the
DAG's status list. On resume, compare those pointers with the current DAG and
Git state, then recompute the frontier; a stale checkpoint cannot complete a
task or authorize re-dispatch.

For each ready task, dispatch a fresh implementer with a scoped brief and then
a fresh reviewer with the brief, Feature Spec, acceptance references, and full
commit diff. A reviewer that sees only a diff is insufficient. The implementer
must run tests and report evidence. The reviewer checks spec compliance,
boundary compliance, test quality, and unintended scope. Fix a finding in a
bounded loop, then re-review the changed range. Two unsuccessful fix rounds
trigger a coordinator take-back and a recorded blocker or ruling.

Keep task execution sequential when a later task consumes an earlier task's
interface. Dispatch tasks concurrently only when the parallel preflight rules
also hold. Each implementer works from the current integration tip in an
isolated worktree or branch, and the coordinator merges completed work before
refreshing the ready frontier. Run the whole relevant suite after frontier
changes, then update the canonical DAG task nodes in dependency order and write
the final checkpoint. If no subagent facility is available, execute the same
brief, TDD, review, and evidence gates in the current session and record the
fallback.
