---
name: dev-tasks
description: 将一个已确认的 Feature Spec 拆解为轻量、按依赖排序且可追溯的任务 DAG，明确验收引用和执行模式。在 dev-spec 之后、dev-build 之前使用。
metadata:
  stage: implementation-planning
  outputs: task-dag
---

# Dev Tasks

## Interaction and reference loading

Follow [requirement-clarification.md](../../protocols/requirement-clarification.md) and [host adapters](../../protocols/host-adapters.md). Use natural conversation for open questions; for a real decision, mandatory input or approval, ask one question at a time via the actual host AskUserQuestion or verified equivalent (2–4 meaningful options, recommendation/reason, Other); disclose missing host capability. Routine authorized work needs no repeated approval. Never fake approval or reopen settled decisions without new evidence. Visual Companion is optional when visual explanation improves a decision, with separate consent before launch; it is neither execution evidence nor approval. Retain decision pointers in the existing checkpoint/handoff or canonical artifact, not another ledger.

Start with SKILL.md. Read only the linked reference whose trigger applies, **before** executing that branch; do not preload all references or source-record.md. Core gates remain mandatory. References supplement, never replace, the current authoritative contracts, approval or evidence.

## Purpose and boundary

`dev-tasks` is the planning gate between a confirmed Feature Spec and
implementation.

```text
dev-spec → dev-tasks → dev-build → dev-verify
```

It creates one authoritative, lightweight Task DAG for one Feature. The DAG
states the outcome of each task, its dependency edges, risk, acceptance
references, execution mode, and current evidence status. It is small enough for
an implementer to consume in a fresh context and precise enough for a reviewer
to reject an incomplete slice.

The Feature Spec remains the authority for behavior, rules, states,
permissions, exceptions, and acceptance. Plane / Agent-OS remains the authority
for formal task identity, assignment, workflow state, comments, and history.
This skill records references and a status snapshot; it does not create a
parallel tracker or replace Plane / Agent-OS state. A local checkpoint or
handoff can point at the DAG and its evidence without copying the tracker.

The planning boundary is strict. This skill writes planning artifacts only. It
does not edit application code, tests, migrations, configuration, prototypes,
Feature Specs, or issue-tracker records. `dev-build` executes the selected
frontier later.

## Activation and inputs

Use this skill when the user asks to split a confirmed feature into tasks,
create a Task DAG, or prepare work for implementation. Route unfinished
behavioral decisions to `dev-refine` or `dev-spec` before producing a graph.

Read the complete Feature Spec and the sources it references before drafting.
When present, also read the approved prototype baseline, the relevant
architecture or ADRs, the repository glossary, project context, and the
current code paths that the feature will cross. Do not infer a dependency from
a layer name or a guessed folder. Record source paths, commits, and versions in
the output.

The minimum input is one Feature Spec with the contract fields defined by
`../../contracts/feature/feature.schema.json` relative to this Skill directory:

- `featureRef`, `title`, and `contractVersion`
- `behavior`, `rules`, `states`, `permissions`, and `exceptions`
- `acceptance`, with stable IDs when the upstream spec supplies them
- `docsImpact`

If an acceptance item has no stable ID, route to dev-spec for reconciliation before enhanced planning. Do not invent an ID in the DAG or edit the Feature Spec. Legacy artifacts remain readable; missing stable AC IDs cannot earn machine coverage PASS. If a missing decision would change the graph, ask one
focused question. Otherwise mark the affected task `BLOCKED` with the missing
source and a condition for resuming.

## Output contract

Use the repository's existing planning location. When none exists, write one
Task DAG beside the canonical Feature Spec under `docs/features/<feature-slug>/` by default, following `../../protocols/runtime-storage.md`. Reuse any existing authoritative Task DAG in place (including legacy `docs/tasks/`); never create a second DAG. The output contains:

```text
tasks.md
```

Do not create one file per task, a second implementation plan, or tracker issue
files. `tasks.md` is the only local Task DAG authority. It must contain
frontmatter with `tasksRef`, `featureRef`, `contractVersion: dev-tasks/v1`,
`sourceRefs`, `statusAuthority: Plane / Agent-OS`, and `createdAt`.

The body starts with a short scope and source table, a derived dependency diagram when tasks have dependency edges, then one concise implementation brief per active task. Keep one machine-readable JSON contract block between the markers `AIB_TASK_DAG_START` and `AIB_TASK_DAG_END`. The JSON block owns structured planning fields and local evidence snapshots; frontmatter mirrors identity only, prose explains decisions and must not maintain another status checklist. The example below is legacy v1; use the enhanced contract described later for newly created/updated linked Features.

Read [DAG formats](references/dag-formats.md) when constructing/troubleshooting JSON projection; example is legacy, new linked Specs use enhanced plan.
Validate the file before handoff with `node "<plugin-root>/contracts/task/validate-task-dag.mjs" --file tasks.md --feature-spec "<feature-spec.md>" --frontier`. The validator rejects multiple contract blocks, blank or duplicate references, cycles, invalid status evidence, and a completed node with incomplete dependencies. Its read-only frontier distinguishes ready, gated, blocked, failed, skipped and completed nodes; it never clears a blocker or writes tracker state. Supplying `--feature-spec` also checks the real `dev-spec/v1` contract, Feature identity and complete acceptance coverage. Without it, acceptance coverage is `NOT_RUN`. The live tracker remains `NOT_RUN` until its configured integration is checked. The programmatic `validateTaskDag(dag, {feature, acceptanceRefs})` interface checks exact Feature identity, unknown references and uncovered acceptance IDs when that source is supplied.
Every node has these required fields from the AIB task contract:

Required taskRef, result, dependsOn, risk low/medium/high, acceptanceRef, executionMode native/parallel/delegated/human-gated, status NOT_RUN/BLOCKED/PASS/FAIL/SKIPPED. See [DAG formats](references/dag-formats.md) for examples.

The node may add `planeRef`, `scope`, `interfaces`, `verification`, `evidenceRef`,
and `notes`. `planeRef` is the existing Plane / Agent-OS task identifier when
one exists. Keep `status` as the latest local evidence snapshot. `NOT_RUN` is
the initial value. `PASS` requires verification evidence, `FAIL` records a
failed check, `BLOCKED` records a dependency or unresolved decision, and
`SKIPPED` records an explicit reason. Do not invent `IN_PROGRESS` or another
state when the AIB contract does not define it. The tracker remains the source
of truth for active status and history.

`executionMode` is a planning choice, not a status:

- `native` runs in the current implementation session and follows the DAG
  order.
- `parallel` permits independent ready nodes to run concurrently after their
  dependencies and shared-state constraints are checked.
- `delegated` assigns a fresh worker or subagent with a bounded handoff and a
  review before merge.
- `human-gated` pauses before an external, destructive, privileged, or
  otherwise approval-required action.

Use the project's adopted mode vocabulary if its ADR defines a stricter set.
Never silently collapse a recorded mode into a generic status.

## Task decomposition rules

Read [decomposition and execution](references/decomposition-and-execution.md) before complex decomposition, mechanical refactor, parallel/delegated or unusual risk/TDD planning.

### Preserve the Feature Spec boundary

One independently demoable/testable vertical outcome with needed schema/API/UI/domain/integration/test/doc work together; no layer/file list or speculative catch-all. Mechanical refactor exception: expand → migrate batches → contract; each batch green or explicit integration boundary; contract depends on all migrations.

### Size and ordering

Fit one fresh context, one observable result; split only independently accept/reject. dependsOn reflects actual data/interface/migration/review gates, all existing IDs, acyclic/rooted, no self/fictional order or transcript dependency.

### Acceptance and risk

Every active AC covered, every task maps to active AC, text stays Spec. Risk low/medium/high by actual permissions/data/security/side effects/coupling/reversibility. High risk human-gated or documented safe mode with review gate; unresolved BLOCKED, never downgrade.

### TDD and verification

For each applicable UI task, bind the exact approved prototype and visual-manifest digest, relevant PAGE/STATE/EVENT/OVERLAY IDs, required profiles/viewports, screenshot pointers and test/replay seam in the existing task scope/verification fields. Use [the fidelity loop](../../protocols/prototype-visual-fidelity.md); missing baseline evidence is a blocker for UI implementation, not permission to reconstruct the layout from prose. Plan a local comparison at each UI slice, and retain the integrated Feature coverage for Verify.

Plan real public test seam and expected red/green, focused then applicable repository/full checks, refactor green; generated/config exceptions explicit. Build writes/runs test before code. Mocks need reason; focused PASS doesn't override failed required full suite. Record commands, outcomes, evidence.

### Parallel and delegated execution

Only DAG-independent and working-state isolated nodes; actual files/migrations/generated/ports/external resources checked. Fresh bounded worker brief; coordinator integrates/checks affected candidate, failed/partial worker stays FAIL/BLOCKED, no advancement from narrative.

## Workflow

### 1. Establish scope and authority

Read the Feature Spec, its prototype and architecture pointers, and current
repository state. Confirm `featureRef`, source revision, acceptance items,
docs impact, and the Plane / Agent-OS project or task references. If the
Feature Spec is missing, stale, or contradictory, stop at a `BLOCKED` handoff to
`dev-spec` with the exact reference that needs resolution.

### 2. Build the acceptance map

Give each acceptance item a stable local reference when needed. Map behavior,
rules, states, permissions, exceptions, and documentation impact to one or
more candidate vertical slices. Include negative paths, permission boundaries,
retries or conflicts, empty states, and migration or rollback behavior when the
Feature Spec requires them.

### 3. Find pre-work and boundaries

Inspect existing code and plans for the smallest prefactor that makes the
feature easy to implement. Put necessary prefactor work first and keep it
independently verifiable. Do not add speculative architecture, unrelated
cleanup, or a second feature boundary.

### 4. Draft and validate the DAG

Write the nodes in dependency order, add only real edges, assign risk and
execution mode, and attach acceptance references. Run the bundled validator
above. If the installed package lacks it, report `BLOCKED` and use Doctor to
repair the package; a checklist cannot substitute for the machine contract.

### 5. Reconcile state and hand off

Compare the DAG with Plane / Agent-OS. Link existing task IDs in `planeRef`
and preserve tracker states. If the user explicitly asks to publish tasks and
has authorized the connected tracker, create or update the corresponding
tracker items through its normal integration. Otherwise leave publication as a
handoff action. Never copy a full tracker history into `tasks.md`.

Return the path to `tasks.md`, the `tasksRef` and `featureRef`, root and blocked
nodes, the chosen execution modes, acceptance coverage, source revision, graph
validation result, and the next safe action `dev-build`. Include any
unresolved question or unverified check.

## Review gates

Before handing off, verify all of the following:

- one Feature Spec is named and its source revision is recorded
- one `tasks.md` is the local DAG authority
- every required task field is present
- every task has one observable result and at least one acceptance reference
- every acceptance item is covered, including error and permission scenarios
- every dependency resolves and the graph is acyclic
- no task is oversized for one fresh context
- vertical slices include their own tests and docs where required
- Verification identifies behavior, the focused test seam and expected observations; Build writes and runs the failing test before production code
- parallel modes have no unreviewed shared-state conflict
- high-risk tasks have a gate, evidence plan, or `BLOCKED` status
- Plane / Agent-OS refs and formal status remain authoritative
- no code, Feature Spec, duplicate tracker state, or unrelated artifact was
  created

## Handoff to `dev-build`

`dev-build` consumes `tasks.md` and the Feature Spec together. It starts with the current validated local ready frontier after reconciling formal state when a tracker is configured; absent integration permits local work with trackerVerification NOT_RUN. It updates formal tracker state only through the configured authorized integration,
records commits and verification evidence, and never reinterprets a task's
acceptance reference. If implementation reveals a behavior change, return to
`dev-spec` and regenerate the affected graph instead of silently editing the
DAG to fit the code.

## Enhanced Feature Spec consumption

For new or updated Specs carrying the in-file AIB_FEATURE_LINKS block, run the enhanced single and set checks from dev-spec, using the exact approved input versions. Read its ID coverage, profile-specific acceptance, test seams and impact notes before decomposition. Preserve AC IDs and text in the one Spec. In the existing DAG sourceRefs add exactly one `feature-spec-sha256:<digest>` (digest reported by validate-feature.mjs); the existing DAG validator refuses mismatched content. When the previous Spec changed, compare the prior approved version, retire/adjust only affected nodes and their dependent frontier, preserve unrelated task IDs and historical evidence, and explicitly revalidate any claimed carry-forward. Do not auto-copy PASS from an old Spec or change formal Plane state based on a digest. Legacy Specs without metadata retain structural validation; don't claim enhanced PASS. No second DAG.


## Adaptive planning and clarification

Use create for a new DAG, update for the same Feature's existing DAG, validate for read-only review. Resolve the canonical path before writing. Read [requirement-clarification.md](../../protocols/requirement-clarification.md). Select direct-planning for clear cases (zero questions), collaborative-planning for material decomposition, sequencing, refactor or collaboration trade-offs, reconciliation for changed Specs, stale plans or in-flight conflicts. Inspect facts first; inherit source-qualified settled decisions. One decision question at a time; AskUserQuestion or verified equivalent with Other for real options; optionally use the existing Visual Companion with consent for complex DAGs. No second discovery interview. Business/acceptance changes → Refine/Spec, visual changes → Prototype, architecture changes → Blueprint/Doc. Record only implementation-specific questions and decisions in the same tasks.md notes with stable source-qualified ID, evidence, authority, scope and affected tasks. Simple planning within explicit implementation authorization needs no repeated approval; material/high-risk trade-offs and necessary authorization require real confirmation. Approved Spec or valid DAG is not permission to execute. Validate never changes artifacts, approval or tracker.

## Code Map, adaptive depth and independent outcomes

Choose depth per task. Light: observable result, dependencies, AC, verification and necessary constraints. Standard: inspect relevant files/symbols/tests, reuse points, interfaces and modification scope. Deep: additionally identify shared resources, protected scope, integration/rollback and risk/reviewer gate. Recheck stale research against current code and Git revision. A compact Code Map in the same Markdown names relevant paths, roles, reusable symbols, what must not change and source revision. Use exact interface names/signatures when they matter to another task, not unnecessary code bodies or fixed token thresholds. Keep Steps/Actions (RED/GREEN/refactor, commands, commits) inside the task. Split/merge only for independently reviewable outcomes in a fresh context; preserve prefactor and expand–migrate–contract. If intermediate migration cannot stay green, record the integration boundary instead of pretending each batch passes.

Load applicable approved sources using dev-spec single/set checks. Derive coverage from AIB_FEATURE_LINKS: behavior/rules/states/permissions/exceptions, AC/evidence route, PAGE/STATE/EVENT/OVERLAY, architecture/API/data, non-functional metrics/constraints and Docs Impact. Check each obligation has implementing task and verification route; each task has a valid source and no added business scope. Cover failure/recovery and consequential overlooked inputs, adding tests to their owning task. PC/mobile Web may share implementation but each in-scope profile needs coverage; WeChat/DingTalk require actual platform verification, never substitute Web. docs-impact.md owns detailed document obligations. Do not duplicate requirement text.

## Human-readable implementation brief and dependency view

Plan the decisions, not the implementation. For each active task use its stable taskRef as a Markdown heading and a short, actionable brief. Use the project's language. Simple tasks may combine these labels into a few lines; do not pad a plan with boilerplate.

- **Outcome**: the observable result; link the canonical AC and upstream constraints.
- **Implementation essentials**: the concrete work to do, relevant reuse points, boundaries and important decisions the implementer must not independently change. Prefer concise statements of responsibility, effects, exceptions and constraints, not generic "implement feature" or a line-by-line recipe.
- **Verification**: focused test seam, representative positive/negative cases, expected observations and any known commands; Build writes the test code and performs RED/GREEN/refactor.
- **Handoff**: what the next task consumes, including applicable interface/data shape, output and dependency; state independent completion requirements.
- **When needed**: Code Map, relevant file/symbol references, interface signatures, exact data contracts, protected paths, risks/rollback and review gate.

Default to no pseudocode, even for deep planning. Only when natural language and interface/data examples cannot convey a load-bearing algorithm, state transition or protocol unambiguously, include the smallest illustrative fragment (prefer a transition table or concise rules where clearer). Never pre-write complete function bodies, test implementations or repeat code that Build must write. Do not duplicate Spec text. For newly created or updated tasks, put the concise implementation essentials and non-negotiable decisions in the existing JSON scope (a short string, not pseudocode), with structured interfaces/verification/plan fields where applicable. The Markdown brief is the readable explanation/projection of those same decisions, not a separately maintained contract. Do not hide a load-bearing choice in notes (excluded from task-plan digest) or prose alone. Reuse references instead of copying upstream requirements. A substantive change must update the canonical fields and revalidate evidence; prose-only presentation changes need not invalidate completion. Existing legacy tasks without scope remain readable; check their implementation brief before resuming or upgrade on explicit update. Build consumes the brief and current repository, implementing within these decisions.

When active DAG has dependency edges include **Task dependencies** Mermaid near top of same tasks.md. Read [dependency projection](references/dependency-projection.md) before running validate-task-dag.mjs --file <tasks.md> --feature-spec <feature-spec.md> --diagram. Copy dependencyMermaid between exact standalone HTML comment markers AIB_TASK_DEPENDENCIES_START / AIB_TASK_DEPENDENCIES_END, recheck diagramStatus MATCH; MISSING/STALE regenerate on create/update, validate only report. All active nodes/edges, prerequisites → dependents, dependsOn only; no fake edges for resource contention. No edges → may omit. Derived disposable visual, not a scheduler or status authority.
## Enhanced in-file Task DAG

Read [enhanced planning contract](references/enhanced-planning-contract.md) before task-planning/v1 create/update/history or evidence reconciliation. Same dev-tasks/v1 JSON, planning.version task-planning/v1 and retired list, per-active-node plan; no stripping enhanced metadata. Enhanced Markdown frontmatter mirrors six identity fields as JSON literals. Legacy structural-only, missing Feature links reconcile at Spec.

Plan depth light/standard/deep, profileCoverage exact AC/targetProfile pairs, union covers all. Parallel/delegated declare writePaths/readPaths/protectedPaths/resources/consumes/produces (empty investigated, absence unknown); safe relative paths/prefixes, explicit exclusive resources, internal consumes has one producing ancestor. High risk riskRationale/reviewGate; necessary gate {scope,reason} independent of executionMode; verification unless genuinely blocked.

Run validate-task-dag.mjs --file <tasks.md> --feature-spec <feature-spec.md> --frontier; update --previous-dag actual committed prior, compare approved Spec and changed links/ACs even same IDs. Preserve tasksRef/taskRef/createdAt, retire with reason/replacedBy, never reuse; propagate dependency/interface impact, preserve unrelated history; invalid/unproven PASS → NOT_RUN/BLOCKED and current evidence/approval cleared, history retained. Spec or ancestor plan change invalidates digest.

Frontier requires exact Spec and repeatable --evidence <index.json> for PASS. Actual evidence IDs bind taskRef, taskPlanDigest, featureSpecDigest, acceptanceRefs, sourceRevision. Coordinator checks Git ancestry, changed paths, accessible artifacts/relevance before reuse. Build local proof not candidate-wide platform acceptance; Delivery needs current candidate task-bound proof; Verify refreshes changed candidate. Never relabel stale evidence or infer PASS from digest.
## Parallel frontier and approval boundary

Enhanced frontier reports parallelCandidatePairs, parallelConflicts and longestDependencyChain (not a time estimate). Pairs are candidates only, not a scheduling command or verified safe group. Check every pair, actual worktree/paths, shared schema/lockfile/generated assets, fixtures, ports, data and permissions before dispatch. Unknown range/resource → investigate or execute serially. Agent decides semantics, depth, risk and concurrency; do not create a fake logical dependency for resource contention. Preserve Build direct/light-plan/strict-plan with parallel/SDD overlays, risk and independent review. Coordinator alone updates canonical DAG after integration.

Keep gated nodes gated even with approval metadata. Real approval is scoped to task plan: {scope,approvedBy,approvedAt,featureSpecDigest,taskPlanDigest,candidate,authorityRef,expiresAt?}. --candidate <full SHA> exposes matching unexpired approvalCandidates, not automatic authorization. Verify real authorityRef, exact scope/candidate and expiry at action boundary; changed plan/Spec/candidate requires renewal. Preparatory reversible work can run within existing authorization; split preparation only if independently valuable. Never change executionMode to evade gate. Gated PASS needs retained scoped approval; actual timing/authority still need inspection.

## Handoff and recovery

Return canonical path, Feature/Task IDs, Spec digest, DAG revision, ready/gated/blocked, pairwise conflicts, coverage/history/evidence statuses, approval scope and next safe route. Distinguish machine, semantic review, approval, tracker and host checks. No configured tracker permits local execution with NOT_RUN; configured but unavailable formal state blocks affected dispatch. Use existing handoff/checkpoint, not worker task files or scheduler. Cross-device handoff: project/repository, featureRef/taskRef, canonical Spec path/digest, DAG path/Git revision or digest, baseCommit, optional planeRef, evidence/approval pointers. Agent-OS owns assignment, dispatch/retry/supervision; Plane formal state; Harness implementation/evidence/recovery. No remote adapter or lock service.

On resume read actual Git/worktree, canonical DAG/Spec, task receipts and tracker if configured; reconcile committed but unintegrated worker results before redispatch. Missing/stale checkpoint is not proof of completion or absence of work. ADR-0009/0011: local runtime ignored, formal evidence durable, existing canonical paths preserved.

## Planning self-review

Check forward/reverse coverage, independent outcomes, test seams/commands, interface signatures/producer dependencies, risk and gate, active profiles, critical negative cases, declared conflicts, stable history and proportionality. Read the task brief as a fresh implementer: confirm scope contains the load-bearing choices, prose does not contradict it, and the generated dependency view matches when applicable. For complex/high-risk plans use a bounded independent read-only reviewer if available; otherwise label self-review. No automatic approval or implementation from machine PASS.
