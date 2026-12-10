# implementation contracts

**Load trigger:** Read before enhanced Spec/Task, UI/multi-profile, scope-change or integration-evidence reconciliation, and complex resume/handoff.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

## Build handoff

At the end of a session, update `.aib-runtime/checkpoint.json` with

- Feature reference and exact Feature Spec and Tasks DAG paths
- completed, current, blocked, and next-ready task IDs
- selected risk and execution mode
- baseline and resulting Git revisions
- changed paths and commit references
- commands and evidence statuses
- assumptions, unresolved decisions, and environment prerequisites
- immutable baseline HEAD, Spec/DAG digests, worker/coordinator role, and
  integration base/head
- task packet, review verdict, conflict-scan result, and current-candidate
  evidence pointers
- next route, normally `dev-build` for remaining tasks or `dev-verify` when
  all tasks are complete

Worker reports, review packages, and evidence needed across devices must use a
persistent project path or a verifiable Git/CI artifact. A local ignored path
may be a recovery pointer, but it cannot be the only cross-device proof. Worker
proof tied to a worker commit is scoped evidence; after integration the
coordinator must rerun the required checks and create evidence bound to the
current integration candidate before updating the canonical Task node.

Return a concise completion report with the tasks completed in this session,
DAG progress, mode, commits, evidence, blockers, and the next safe AIB route.
When all tasks are complete, hand off to `dev-verify`. Do not claim browser
acceptance, release readiness, or archive completion from this skill alone.

---

## UI fidelity implementation boundary

When a task affects a page or interaction, read the approved `ui-fidelity/v1`
contract together with the Feature Spec. Keep the `prototypeVersion` stable,
bind every changed `PAGE/STATE/EVENT` to an implementation reference, reuse
the declared fixture and content profile, and consume the declared token source.
Use a shared overlay host and platform adapter for modal, dialog, drawer,
popover, toast, confirm, alert, and global-error behavior. Do not call browser
`alert()`, `confirm()`, or `prompt()`; the UI fidelity validator treats
those calls as a failure.

Web, mobile Web, WeChat mini-program, and DingTalk mini-program share semantic
page/state/event IDs but have different runtime capabilities. Do not copy Web
DOM/history/portal assumptions into a mini-program. Mark a target as planned or
out of scope until its adapter and host evidence exist.

## Enhanced Feature Spec preflight

Read the canonical approved Spec including its linked acceptance and source scope. A DAG bound to enhanced Spec content must match the digest returned by validate-feature.mjs; the existing preflight validator now rejects stale bindings even when AC IDs match. On change stop the affected work and route to dev-spec/dev-tasks for impact reconciliation, not a blind update of the digest or status. Keep untouched work and history; check the declared platform and overlay obligations and exact acceptance evidence routes. Local acceptance evidence for an enhanced Feature records `featureSpecDigest` and applicable `targetProfile`; no substitute Web evidence for mini-program runtime.


## Enhanced Task planning consumption

For planning.version task-planning/v1 read current Spec/links, canonical task plan including scope, and the task's concise Markdown implementation brief. Treat the brief and dependency diagram as readable views, not separate task authorities. Do not repeat full planning or prewrite pseudocode when the existing decisions suffice; implement and test them. If brief and canonical fields disagree or a load-bearing decision exists only in prose, reconcile with dev-tasks before affected work, rather than accepting a stale task-plan digest. Run validate-task-dag.mjs --file <tasks.md> --feature-spec <feature-spec.md> --frontier --candidate <current Git candidate SHA> with repeatable --evidence <index.json> for existing PASS evidence IDs. A completed enhanced Task without a current candidate-bound evidence index is BLOCKED; do not accept stale worker proof or silently rebind its sourceRevision. Check actual Git lineage, artifact accessibility and changed paths before reusing local proof; stale/missing proof routes to dev-tasks/update. Record taskRef, taskPlanDigest from frontier.taskPlanDigests, featureSpecDigest, sourceRevision and relevant ACs in task evidence. Recompute after integration/resume. No configured tracker permits local execution with NOT_RUN; configured tracker requires reconciliation.

Use existing Build procedures, not another mode. Only parallelCandidatePairs are candidate pairs; inspect every pair and actual scope/resource isolation; no isolation → serial fallback. Pass declared paths, interfaces and resources into existing worker brief. Compare returned actual paths to scope; reconcile changes before integration, coordinator alone updates DAG. For plan.gate or human-gated, approvalCandidates is a bound record candidate: verify actual authorityRef, scope, plan digest, Spec, exact current Git candidate and expiry before gated action. Do not rewrite mode to bypass.

Persist actual evidence IDs, not another ledger. On changed Spec/ancestor plan preserve Git history, revalidate applicable checks. Build task-local PASS is not final platform acceptance. Verify obtains current integration candidate proof. Handoff uses project/repo, Feature/Task IDs, Spec/DAG refs and digest/revision, base/head, evidence/approval and optional planeRef; reconcile orphaned vs integrated commits before retry.

## Implementation contract refinements

### Derived Implementation Packet

Build derives one short Implementation Packet from the canonical Feature Spec, Task DAG, repository inspection, and validator output. It is a transient execution input or checkpoint/report section, not a second plan, task ledger, schema authority, or scheduler. It contains project/repository/worktree, Feature and Spec digest, Tasks and taskPlanDigest, TaskRef/dependsOn/ACs, risk and procedure, approved decisions and interfaces, baseline HEAD, owned and prohibited paths, resources, profile coverage, pre-agreed test seams, verification commands, provider prerequisites, and report/evidence/review pointers. Build consumes the packet and does not rewrite the PRD, Spec, DAG, or full pseudocode.

Missing behavior decisions, public seams, interfaces, permissions, profile applicability, or rollback rules block implementation and return to the owning upstream Skill.

### Role and authority

In serial Direct, Light Plan, or Strict Plan execution, the current Build Agent is both implementer and coordinator and may update the canonical Task node after evidence passes. A delegated worker is never the coordinator: it writes only owned paths and its report, and never edits the Feature Spec, Tasks DAG, shared checkpoint, lockfile, shared fixture, or generated aggregate. Parallel and SDD have exactly one coordinator; only that coordinator integrates commits, regenerates current-candidate evidence, updates the DAG, and writes shared checkpoint state.

The DAG's executionMode remains the planning vocabulary. The selected Build procedure is execution metadata only and must not change load-bearing task fields or task digests.

### Baseline, candidate, and evidence sequence

At task start record the immutable baseline HEAD, current Spec digest, DAG/taskPlanDigest, worktree, and role. On resume compare all of them with current Git lineage and recompute the frontier. A changed Spec or ancestor plan invalidates affected evidence and ready state; do not blind-rebind a digest.

Worker evidence is scoped to the worker commit. After coordinator integration, rerun the required checks and generate task evidence against the resulting integration candidate SHA. Only this current-candidate evidence may advance a canonical Task node or be consumed by Verify and Delivery. A missing candidate, inaccessible artifact, or orphaned commit leaves the task pending or BLOCKED.

### Adaptive verification cadence

Always run Red and Green focused checks for behavior changes. Run package checks for the changed boundary, contract checks for API/schema/permission changes, integration checks for producer/consumer or shared-resource changes, and full relevant suites once at the integration candidate or when risk requires them. Do not rerun a full suite after every worker or frontier change when the changed boundary does not require it; record the reason and downstream verification owner.

### Scope-change and return matrix

| Discovery | Build action | Route |
| --- | --- | --- |
| User-visible behavior, AC, permission, prototype, or architecture changes | Stop and preserve evidence | `dev-refine`, `dev-spec`, or owning ADR |
| Task granularity, dependency, producer/consumer, or AC coverage defect | Stop and preserve unrelated work | `dev-tasks` update |
| Pure implementation obstacle, regression, CI or test failure | Diagnose or create Bug Record | `dev-debug` |
| Missing provider, platform, environment, or configured tracker reconciliation | Keep pending with evidence status | `BLOCKED` or `NOT_RUN` |
| Destructive, security-sensitive, or irreversible action | Verify authority and scoped approval before action | human-gated |
| Implementation-only deviation with no behavior or contract change | Record a ruling in checkpoint/report | continue within current Task |

Never silently widen scope, rewrite a task mode, or use a skipped status to bypass a dependency or approval.

### SDD review and integration contract

Each SDD Task has a fresh implementer, an independent reviewer, and a review package that points to the original packet, Spec, ACs, base/head, diff, test/evidence artifacts, and actual changed paths. The reviewer returns `PASS`, `CHANGES_REQUESTED`, `BLOCKED`, or `NOT_RUN`. A fixer uses a fresh context for bounded corrective rounds; unresolved findings return to the coordinator. The coordinator owns the integration branch, confirms the worker is based on the current integration tip before completion, retains the review/evidence pointers, and removes temporary worktrees after integration. A final whole-branch review remains the downstream `dev-review` responsibility; Build may perform only scoped implementation review.

Model/provider selection is an adaptive tie-breaker based on mechanical work, integration complexity, architecture uncertainty, review difficulty, available isolation, and expected token cost. It must be recorded as execution metadata, never used to lower a risk gate. Continuous execution may proceed without asking between routine tasks; pause for destructive/security/external side effects, missing decisions, or an irreparably invalid plan.

### OpenSpec-compatible source revalidation

For Markdown or projected DAGs, locate the current Task using the parser's stable TaskRef and current source location before editing. After updating one node, re-read and revalidate the same DAG, dependencies, frontmatter, digests, and evidence. Guidance, notes, diagrams, and context are readable aids; none is completion evidence unless bound through the canonical contract.

### Multi-profile implementation boundary

For every profile declared applicable by the Task plan, Build must establish an implementation mapping and run the applicable static or build checks. Real browser or mini-program runtime evidence belongs to `dev-verify`. Do not mechanically split a vertical Task by terminal, but do not claim a four-profile implementation from a single Web mapping. A profile without an adapter or host evidence remains explicitly planned, out of scope, NOT_RUN, or BLOCKED.
