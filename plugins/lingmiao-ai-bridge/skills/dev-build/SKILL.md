---
name: dev-build
description: 依据权威 Tasks DAG（任务依赖图）实现一个 Feature Spec，按风险选择直接执行、轻量计划、严格计划、并行或 SDD 模式，同时遵守 AIB 契约和 ADR-0006 边界。
license: MIT
metadata:
  stage: implementation
  inputs: feature-spec, tasks-dag, bug-record, project-context
  outputs: code, tests, commit, checkpoint, evidence
---

# Dev Build

`dev-build` turns one reviewed Feature Spec into code, tests, configuration, and commits through the AIB implementation stage in the AIB route. It performs local implementation checks only and does not run a full repository Code Review. The repository Review gate belongs to dev-review after dev-verify. It works through the one authoritative Tasks DAG for that Feature, checking each task only after its acceptance evidence passes. It is the native implementation stage in the AIB route.

```text
dev-spec → dev-tasks → dev-build → dev-verify → dev-review → dev-ship
```

## Interaction and reference loading

Follow the shared [clarification protocol](../../protocols/requirement-clarification.md) and [host adapters](../../protocols/host-adapters.md). Routine authorized work proceeds without repeated questions. For a real choice, mandatory input or approval use actual host `AskUserQuestion` or a verified equivalent (2–4 options, recommendation, Other); otherwise use conversation. Never fake approval; route business/architecture decisions to their owner. Visual Companion is optional for useful visual decisions, with separate consent before launch; it is not execution evidence or approval. Retain decision pointers in the existing checkpoint/handoff.

Start with SKILL.md. Read only the linked reference whose trigger applies, **before** executing that branch; do not preload all references or source-record.md. Core gates remain mandatory. References supplement, never replace, canonical contracts, evidence, provider policy or authority.

## Activation and boundaries

Use this skill when the user asks to implement, continue, or finish a Feature
Spec task, or when `/aib:go` finds a resumable build checkpoint. A bug fix may
enter through a Bug Record when the fix is mapped to a Feature or an explicit
regression task.

Required inputs are a Feature Spec, its Tasks DAG, and the project rules and
architecture that those artifacts reference. Read the complete files before
editing. Read the relevant glossary, ADRs, prototype baseline, API contract,
project context, and Bug Record companions when they are referenced. Inspect
the current repository, package scripts, test commands, branch, working tree,
and the paths named by the next task.

This skill owns implementation changes and task-level verification. It does
not own product scope, behavior requirements, architecture decisions, formal
task state in Plane or Agent-OS, release approval, or the final acceptance
index. Route those needs to `dev-refine`, `dev-spec`, `dev-tasks`,
`dev-verify`, or `dev-ship`.

AIB's implementation boundaries are binding.

- Keep one Feature Spec per Feature and one Tasks DAG per Feature. Do not make a
  second checklist, story state machine, issue tracker, or competing plan that
  can be mistaken for task authority.
- Keep the existing Feature Spec, prototype contract, architecture, glossary,
  and ADR decisions authoritative. A prototype governs approved visual and
  interaction behavior. Business rules, permissions, exceptions, interfaces,
  and non-functional requirements come from the Feature Spec and architecture.
- Keep formal task and bug state in Plane or Agent-OS. AIB writes only local
  checkpoints, evidence pointers, Feature/Bug/project-context references, and
  Git commit references.
- Keep the ADR-0006 native route and its handoff boundaries. Implementation
  ends with code, tests, commits, and a recoverable checkpoint. Verification,
  browser acceptance, release, and documentation synchronization remain
  downstream stages.
- Do not silently change a requirement, invent a missing task, reorder a
  dependency, bypass a permission boundary, or turn a deferred ADR decision
  into an implementation detail. Stop and route the mismatch to `dev-refine`,
  `dev-spec`, or the owning ADR.

If no valid Feature Spec or Tasks DAG can be located, do not create one here.
Report the exact missing artifact and route to `dev-spec` or `dev-tasks`.
If a selected task is blocked by a missing dependency, use the DAG's dependency
order and work on the first ready task instead. If no task is ready, leave a
checkpoint with the blocker and stop.

## Risk and mode selection

Classify the selected task before choosing the execution mode. Use the highest
applicable risk. A user-requested stricter mode is allowed. A looser mode must
not bypass a higher-risk gate.

- Low/reversible isolated boundary → direct, focused evidence and commit.
- Medium/multiple files or new behavior → light-plan, brief/interface map, TDD and commit.
- High/auth/privacy/API/schema/data/concurrency/migration/irreversible or unknown boundary → strict-plan, recovery/test matrix and review with current-candidate proof.
- Independent ready tasks may use parallel; complex/fresh-context review may use SDD. Both are overlays, never lower the risk gate. Shared mutable paths, resources, lockfiles, migrations, fixtures or unknown isolation force serial. Do not use elapsed time or token counts as risk gates.

## Shared preflight

Complete this preflight for every mode.

1. Identify the Feature reference, Feature Spec path and revision, Tasks DAG
   path and revision, selected task IDs, and the current Git revision.
   Run `node "<plugin-root>/contracts/task/validate-task-dag.mjs" --file "<tasks.md>" --feature-spec "<feature-spec.md>" --frontier`.
   Recompute from the canonical DAG after each integrated task and on resume.
   Only `frontier.ready` is a proposed ready set; `trackerVerification: NOT_RUN`
   requires reconciliation with Plane / Agent-OS before acting. `gated`, explicit
   `BLOCKED`, failed and skipped nodes are not automatically resumed. Resolve
   their approval, blocker or corrective attempt explicitly in the same DAG.
2. Read the Feature Spec, the relevant task sections, referenced design and
   architecture artifacts, repository rules, and every companion path named by
   the task. Preserve the exact acceptance IDs and task dependency IDs.
3. Confirm the selected task is still pending (`- [ ]` in a checkbox DAG or
   `NOT_RUN`/`BLOCKED` in a field-based native DAG) and its description and
   acceptance reference still match. If the source line moved or changed,
   reload the DAG and use the refreshed location.
4. Check the working tree and branch. Preserve unrelated user changes. Do not
   reset, clean, force-push, rewrite another agent's work, or modify generated
   files outside the task's scope.
5. Map the task's files, interfaces, owned data, module boundary, test seam,
   rollback or recovery action, and documentation impact. State any assumption
   in the checkpoint. Missing information that changes behavior, scope,
   safety, ownership, or compliance is a blocker for `dev-refine` or `dev-spec`.
6. Preserve the DAG's planning vocabulary in its canonical `executionMode` (`native`, `parallel`, `delegated`, or `human-gated`). Record the selected Build procedure (`direct`, `light-plan`, `strict-plan`, `parallel`, or `SDD`) only in the checkpoint, evidence, worker report, or other non-authoritative execution record. Never overwrite the planning mode with the procedure name or put a procedure-only choice into load-bearing task scope.
7. Resolve the current worktree root with `../../scripts/lib/project-storage.mjs`
   and follow `../../protocols/runtime-storage.md`. Write or refresh
   `.aib-runtime/checkpoint.json` before risky edits. The
   checkpoint records Feature and task references, mode, DAG path, current Git
   revision, completed and remaining task IDs, next ready task, changed paths,
   commands and evidence status, blockers, and the next AIB route. It is a
   recovery pointer, never a second task ledger.

## Mode procedures

Read [execution modes](references/execution-modes.md) before light/strict planning, parallel or SDD, or unusual direct-mode DAG/commit handling.

### Direct mode

Low-risk ready task: focused Red/Green or documented alternative, minimal change, applicable checks, diff review and coherent commit. Only coordinator updates exact task node after evidence passes.

### Light-plan mode

Derive a short Spec/Task/AC-linked memo of files, interfaces, tests and rollback; not a second DAG or checklist. Execute TDD and checkpoint meaningful boundaries.

### Strict-plan mode

Freeze owned/prohibited paths, interfaces/data flow, ACs, applicable test matrix, migration/recovery, observability, docs and review focus before coding. Resolve missing upstream decisions; required unverified checks block completion.

### Parallel mode

Only independent ready tasks with disjoint owned paths/interfaces/resources, Agent conflict review plus deterministic checks and real isolation. Workers receive a scoped Implementation Packet; isolated worktree/branch; report base/head, actual paths and proof; never edit Spec/DAG/shared checkpoint/shared resources. One coordinator verifies lineage/conflicts, integrates, reruns required checks against integrated SHA, updates exact nodes and recomputes frontier. Failed integration returns to worker or serial.

### SDD mode

Fresh implementer then independent fresh reviewer with packet, Spec/ACs, diff and tests. Correct/re-review in bounded loop: two unsuccessful rounds trigger coordinator take-back and blocker/ruling. Respect dependencies; parallel only under isolation gate. Record role, baseline, digests and review pointers in existing checkpoint. If no subagents, same TDD/review gates in-session with disclosed fallback; no duplicate ledger.
## TDD and implementation loop

For every behavior change and bug fix, follow this loop.

1. **Declare the seam**. The Task brief or Implementation Packet names a
   stable public seam and states what the test can catch and what it cannot.
   If the seam or observable behavior is undecided, return to `dev-spec` or
   `dev-refine`; do not invent it during implementation.
2. **Red**. Write one test for one vertical slice through the public boundary,
   using an independent expected value. Do not mock the object under test,
   assert implementation details, or derive the expected result from the same
   algorithm.
3. **Verify red**. Run the narrowest command and confirm the failure is caused
   by the missing behavior rather than a typo, fixture, or environment problem.
4. **Green**. Implement the smallest production change that makes the test pass.
   Keep framework, transport, persistence, and external services behind the
   repository's existing boundary.
5. **Verify green**. Run the focused test and the applicable changed-boundary
   checks. Add integration or full-suite checks only when the changed boundary
   requires them; record deferred checks for `dev-verify`.
6. **Review/refactor**. Refactoring belongs after green and is reviewed with the
   changed range. Do not add unrelated behavior or hide an unclear Red/Green
   cycle inside a broad refactor.

Generated code, configuration-only edits, and throwaway prototypes may use a
predeclared alternative check, but the exception must be visible in the task
brief and evidence. A test that passes immediately requires an explanation of
whether the behavior already existed or the test failed to exercise it. Never
mark a task complete without an observed check.

## Task completion and evidence

A task may be marked complete only when all of the following hold.

- The implementation satisfies the task description and every referenced
  Feature acceptance item.
- The focused test and all checks required by the changed boundary have run.
  Broader package, integration, migration, API, browser, or security checks run
  when their boundary is affected. A skipped or deferred check has an explicit
  reason and downstream owner; a worker-scoped PASS is not reused as final
  integration evidence.
- The final diff contains only the task's intended paths, with no credentials,
  debug output, unpinned dependency, accidental route, cross-module persistence
  access, or framework import in a domain core.
- Every command has an evidence result with `PASS`, `FAIL`, `SKIPPED`,
  `NOT_RUN`, or `BLOCKED`, an observed time, and artifact or log pointers.
  Never describe an unrun check as passing. A scan that matches zero target
  files is `NOT_RUN` or `BLOCKED`, not proof of absence.
- The task has a coherent commit or an integrated worker commit. Record its
  revision in the checkpoint and task result.
- The exact task node is changed to complete in the authoritative DAG only
  after the checks pass. For a checkbox DAG, change only the task's unchecked
  marker. For a field-based native DAG, set only that node to `PASS` and attach
  evidence. Re-read the DAG and report updated progress. Do not change future
  task nodes speculatively.

When a check fails, keep the task pending, record the failure and reproducible
command, and use `dev-debug` when root-cause work is needed. When the task
requires behavior or architecture outside its Feature Spec, pause and route to
`dev-refine` or `dev-spec`. When a task cannot be verified in the current
environment, leave it `BLOCKED` or `NOT_RUN` with the missing prerequisite.

## Build handoff

Update .aib-runtime/checkpoint.json with canonical Feature/Spec/DAG paths and digests, completed/current/blocked/next-ready Task IDs, risk/procedure, baseline and resulting SHA, worktree/role, changed paths/commit, packet/worker/review/conflict pointers, command statuses, evidence/approval references, assumptions, blockers and next route. Durable project or verified Git/CI artifact pointers are required across devices; local-only pointers are not sufficient. Worker proof is scoped; coordinator regenerates evidence on integrated candidate before advancing DAG. Report actual progress and route to dev-build or dev-verify, not browser acceptance or release. Read [implementation contracts](references/implementation-contracts.md) for complex resume or evidence reconciliation.

## UI fidelity implementation boundary

For approved high-fidelity Web UI, [the fidelity loop](../../protocols/prototype-visual-fidelity.md) is required before editing: run `validate-ui-fidelity.mjs --phase build --root <project> --visual-loop <relative-bundle-ref>` with the canonical input and inspect actual approved first-screen/full-page/component PNGs using an image-capable host. Record concrete observations and pointers in the task packet/checkpoint; a filename or DOM snapshot is not visual inspection. Implement within the approved layout and interaction contract. After every UI task, replay its real states, capture through the shared helper, run the scoped comparison and review the image pairs. Fix mismatches; missing/blocked evidence prevents claiming the UI task's acceptance. Integrated verification remains downstream. No redesign or baseline replacement to make a check pass.

For UI tasks consume approved ui-fidelity/v1, prototypeVersion, PAGE/STATE/EVENT mappings, fixture/content profile and token source. Shared overlay host/platform adapters required; browser-native alert(), confirm(), prompt() forbidden. Web and mini-program share semantic IDs, not runtime evidence. Build static/build checks are not runtime acceptance.

Read [implementation contracts](references/implementation-contracts.md) before UI/multi-profile, enhanced Spec/Task or scope-change work.

## Enhanced Feature Spec preflight

Check approved Spec digest binding before work. Stale Spec/DAG → dev-spec/dev-tasks impact reconciliation, never blind rebind. Evidence includes featureSpecDigest and applicable targetProfile.

## Enhanced Task planning consumption

For task-planning/v1 consume canonical DAG and concise brief, no second plan or pseudocode. Run validate-task-dag.mjs --file <tasks.md> --feature-spec <feature-spec.md> --frontier --candidate <current Git candidate SHA> with repeatable --evidence <index.json>. Validate taskRef, taskPlanDigest, featureSpecDigest, sourceRevision and ACs; current candidate-bound evidence mandatory for PASS. No configured tracker permits local execution with NOT_RUN; configured tracker requires reconciliation. Only parallelCandidatePairs are proposed pairs; inspect actual isolation. For human-gated tasks verify approvalCandidates, authorityRef, scope, plan/Spec digest, candidate and expiry. Never bypass via executionMode.

## Implementation contract refinements

### Derived Implementation Packet

Transient canonical task view: project/repo/worktree, Feature/Spec and DAG/task digests, TaskRef/deps/ACs, approved decisions, risk/procedure, baseline, paths/interfaces/resources, profiles, test seams/commands and evidence/report pointers. Not a new authority.

### Role and authority

Serial Build Agent is coordinator; delegated workers own paths and reports only. Exactly one coordinator integrates, regenerates current-candidate evidence, updates canonical nodes/checkpoint.

### Baseline, candidate, and evidence sequence

Freeze baseline HEAD, Spec/DAG/taskPlanDigest, worktree and role; recheck Git lineage and orphaned vs integrated commits on resume. Drift invalidates affected proof. Worker proof is scoped; rerun required checks on integrated candidate before advancing node. Missing candidate/inaccessible evidence is BLOCKED.

### Adaptive verification cadence

Focused Red/Green for behavior; package, contract, integration and full suites as changed boundary/risk requires. Record deferred checks and owner. Run required full suite on integration candidate, not blindly per worker.

### Scope-change and return matrix

Behavior/AC/permission/prototype/architecture drift → dev-refine/dev-spec/ADR; decomposition/dependency/coverage → dev-tasks; root cause/test failure → dev-debug; missing environment/tracker → BLOCKED/NOT_RUN; destructive/security action → scoped human approval. Record implementation-only rulings; never widen silently.

### SDD review and integration contract

Reviewer returns PASS/CHANGES_REQUESTED/BLOCKED/NOT_RUN. Coordinator retains review, conflict and evidence pointers, checks base/head and cleans worktree only after integration. Full repository review belongs to dev-review. Provider choice is metadata, not gate bypass.

### OpenSpec-compatible source revalidation

Locate stable TaskRef/current source, update one node and revalidate DAG, dependencies, digests/evidence. Notes/diagrams are not proof.

### Multi-profile implementation boundary

Map applicable profiles and run static/build checks; missing adapter/host stays planned/out of scope/NOT_RUN/BLOCKED. Web is not WeChat/DingTalk runtime evidence.
## ADR-0016 documentation/context handoff

ADR-0016: inspect the existing Project Context Pack only when the task needs project background. Record all affected documentation categories in the existing docs-impact.md (keep the legacy primary docsImpact). Route necessary factual edits to dev-doc before freezing the candidate; Git includes staged, unstaged and nonignored new paths.
