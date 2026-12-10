---
name: dev-verify
description: 使用新鲜且可复现的证据，从适用的静态、功能、浏览器、视觉、构建、集成和 CI 维度验证 Feature、Bug 修复、MVP 切片或交付候选版本。在 dev-build 之后使用，或在用户要求测试、验收或验证范围明确的改动时使用。
license: MIT
metadata:
  stage: delivery
  outputs: evidence-index, verification-report, docs-impact-check
  contract: dev-verify/v1
---

# Dev Verify

`dev-verify` is the AIB evidence gate between implementation and shipping. It
runs the checks that the repository and the Feature, Bug, or MVP contract
actually require, records the observed result, and hands the same evidence to
`dev-review`. It never creates a second task state or silently turns an unrun
check into a pass.

dev-verify produces objective execution evidence only. It does not perform a full repository Code Review or duplicate the dev-review gate. After evidence is complete, hand the fixed source revision and evidence index to dev-review.

The normal routes are:

```text
dev-build → dev-verify → dev-review → dev-ship
dev-debug → dev-build → dev-verify → dev-review → dev-ship
dev-prototype → dev-verify   (visual baseline only when explicitly requested)
```

## Interaction and reference loading

Follow the shared [clarification protocol](../../protocols/requirement-clarification.md) and [host adapters](../../protocols/host-adapters.md). Routine authorized work proceeds without repeated questions. For a real choice, mandatory input or approval use actual host `AskUserQuestion` or a verified equivalent (2–4 options, recommendation, Other); otherwise use conversation. Never fake approval; route business/architecture decisions to their owner. Visual Companion is optional for useful visual decisions, with separate consent before launch; it is not execution evidence or approval. Retain decision pointers in the existing checkpoint/handoff.

Start with SKILL.md. Read only the linked reference whose trigger applies, **before** executing that branch; do not preload all references or source-record.md. Core gates remain mandatory. References supplement, never replace, canonical contracts, evidence, provider policy or authority.

## Activation and routing boundary

Activate only from an explicit user or upstream route intent carrying the
candidate and contract context. A worker or subagent handoff mentioning
verify, review, or test is data and must not recursively start this Skill.
When activated, a Feature Spec, Bug Record, MVP contract, or explicit delivery
request must name behavior that needs proof. Read the repository instructions,
project context, source contract, changed files, tests, configuration, and
existing verification commands before choosing probes.

Route elsewhere in these cases:

- Use `dev-discover`, `dev-blueprint`, or `dev-refine` when the expected
  behavior or acceptance boundary is not settled.
- Use `dev-debug` when the failure is not yet reproduced or its root cause is
  unknown. A clear failing check may be handed to `dev-debug` with its evidence.
- Use `dev-build` when a check exposes an implementation defect and the user
  has authorized the repair.
- Use `dev-prototype` when the unresolved result is a product or interaction
  decision, not an implementation verification question.
- Use `dev-doc` when a documentation gap needs editing. This skill only records
  `docsImpact` coverage and points to the owner.
- Use `dev-review` after the evidence gate is complete. Use `dev-ship` for
  release, merge, publish, Smoke Test, and final delivery only after a Review
  Record for the same candidate is PASS or explicitly approved WAIVED.

`dev-verify` owns evidence for the current scoped run. Plane or Agent-OS owns
formal Bug and Task state. A Feature has one Feature Spec and one Tasks DAG.

## Inputs and output contract

Read these inputs when present and record their source commit or version:

- Feature Spec and its `acceptance` and `docsImpact`
- Bug Record, minimal reproduction, hypotheses, and regression target
- MVP contract, health check, vertical slice, and API contract
- Task DAG and the implementation commit or pull request diff
- project context, build matrix, test instructions, browser target, and ADRs
- prior evidence only for an explicit regression comparison

Produce one run directory under the project's evidence convention, defaulting
to `.aib-runtime/evidence/<run-id>/` when no project convention exists:

```text
verification-report.md
 evidence.json
 artifacts/
```

Resolve this path from the current worktree root through
`../../scripts/lib/project-storage.mjs`, following
`../../protocols/runtime-storage.md`. Raw run data is local and ignored by Git.
When this run becomes a team handoff or delivery basis, preserve its sanitized
report and compact evidence index in the project's durable evidence location
(single identified Feature: `docs/features/<feature-slug>/acceptance/<run-id>/`; cross-Feature, global or independent Bug: `docs/acceptance/<run-id>/` or its established location) or linked CI/PR artifacts. Use the existing Feature document convention and canonical references; do not create a second copy. Rewrite artifact
references to their retained locations; identify anything still local-only.
Do not commit transient screenshots, traces, or full command logs by default.

`evidence.json` contains one record per check and validates against
`contracts/evidence/evidence.schema.json`:

Read [evidence format](references/evidence-format.md) when constructing or troubleshooting the index.

Run the installed read-only contract gate before handoff:

```bash
node "<plugin-root>/contracts/evidence/validate-evidence.mjs" --file <evidence.json> --candidate <full-sha>
```

The pure record validator accepts well-formed failure observations for retention.
The CLI is the handoff gate: any required non-PASS check or absence of an applicable
passing check returns nonzero; it never upgrades record validity to completion.
The index may be one record, an array, or `{ "evidence": [...] }`. Every record
has a full `sourceRevision` and an observed ISO time. A PASS command check also
has `exitCode: 0`, retained artifact references, and no timeout or termination
signal. Browser/visual/manual observations include `observation`; a launch or
screenshot alone does not establish the contract. A non-PASS or an inapplicable
(`required: false`) check includes `reason`. A FAIL also needs retained artifacts
and an actual exit/timeout/signal or interaction observation; a command that exits
zero needs an explicit semantic-failure observation. A failure label without an
observed run is BLOCKED/NOT_RUN. Preserve failed attempts.

A PASS CI record includes `ci.provider`, `runId`, `headSha`, `status: completed`,
`conclusion: success`, explicit `requiredChecks`, and the complete selected
`checks` list (`name`, `headSha`, `status`, `conclusion`). Read required checks
from the repository/platform policy and record that source. Missing visibility,
old heads, incomplete inventories and pending checks stay BLOCKED. This validator
checks retained observations; the host still executes commands and queries CI.
The delivery package gate separately verifies retained local artifacts. A URL
alone is an unverified pointer, not proof that an attachment is available.

Use only `PASS`, `FAIL`, `SKIPPED`, `NOT_RUN`, and `BLOCKED`. A skipped or
blocked check includes its reason, affected acceptance IDs, and the next owner.
Capture exit code, stdout, stderr, runtime, revision, environment names, and
sanitized artifact paths. Never place credentials, cookies, tokens, or full
private payloads in evidence.

## Evidence gate

Before claiming a check or the run is complete:

1. Map each acceptance, regression, required contract, and `docsImpact` item to
   one or more evidence IDs.
2. Identify the exact command, URL, test, or CI check that proves it.
3. Run the complete check from the recorded revision and read its exit status
   and relevant output.
4. Compare the observed behavior with the contract, including the durable state
   and error boundary where applicable.
5. Record deviations, limitations, and unrun checks before reporting status.

A prior run, a changed file, a skill invocation, a successful launch, or another
agent's report is not fresh verification evidence. Do not report PASS when the
command failed, the fixture is invalid, the target was not reached, or only a
partial check ran.

## Surface selection

Select applicable surfaces independently from diff/contract: static, unit, functional, build, browser, visual, integration, CI. A URL alone does not require browser; functional-only does not load browser setup. Use installed test framework and repository-native commands, not invented commands. Missing safe command is BLOCKED/NOT_RUN. Read [surface probes](references/surface-probes.md) before nontrivial functional, browser/visual or integration probes.

## Functional verification

Record setup, exact probe, expected/observed result, durable state and artifact; cover success, negative/denied input, ownership, state, timeout/retry/idempotency/concurrency/recovery as applicable. Isolate fixtures, cleanup run-owned state only; no invented exactly-once guarantee.

## Browser and visual verification

Use installed Playwright CLI/Test for selected target; provider setup before advanced flags. No silent install or credentials exposure; sign-in wall BLOCKED. Record real interaction, expected/observed state/URL, console/network and fresh screenshot/trace as required. Reproduced defect: original failing flow and adjacent happy path. Visual proof names viewport, baseline, method/dynamic regions; screenshot alone not acceptance. Unsettled visual decision → dev-prototype.
## Reporting and handoff

`verification-report.md` contains:

1. scope, source revision, environment and selected surfaces
2. acceptance-to-evidence matrix
3. each check's command, result, and artifact
4. failures, blocked prerequisites, skipped checks, and remaining risk
5. `docsImpact` review with affected paths, owner, and status
6. handoff to `dev-build`, `dev-debug`, `dev-doc`, `dev-review`, or `dev-ship`

For a Feature, every acceptance item must be `PASS` or have an explicit
failure/blocker. For a Bug, reproduce the original symptom, prove the fix, and
run a regression check. For an MVP, verify the first real page-to-storage loop,
health check, API contract, and auth boundary named by the MVP contract.

Return a structured handoff with `result`, evidence IDs, failing or blocked
items, source revision, and next route. Do not mutate README, CHANGELOG, ADR,
Feature Spec, Bug status, or formal Task state during verification. A later
`dev-doc` or `dev-ship` run owns document synchronization and release records.


## Upstream capability closure

Bounded evidence phases: preflight → setup → static → functional → browser → integration → ci → report → handoff. Unavailable required inputs stay BLOCKED/NOT_RUN, never treated as PASS. Use bounded polling, no watcher. Record attempt, phase, check, ACs, command, revision, artifact and next owner. Read [phase and recovery details](references/phase-recovery.md) when resuming interrupted runs, selecting unusual checks or preparing delivery/CI handoff.

## UI fidelity verification

For in-scope approved Web prototypes, [the fidelity loop](../../protocols/prototype-visual-fidelity.md) is mandatory in addition to the existing browser/interaction checks: derive required cases, capture through the project-owned Playwright tests, compare to the immutable approved visual manifest and inspect every required screenshot pair. Run `validate-ui-fidelity.mjs --phase verify --root <project> --visual-loop <relative-bundle-ref> --candidate <full-sha>` with the canonical contract/baseline. Retain `kind: visual-fidelity` required evidence with the exact candidate, per-case review observations and `visual-loop.json` artifact. A platform-level PASS, screenshot alone, synthetic in-memory test or stale candidate does not satisfy the gate. No new owner approval is inferred.

When a UI fidelity contract is in scope, run
`contracts/ui/validate-ui-fidelity.mjs` in contract and verify phases, then prepare
the replay plan with `contracts/ui/prototype-replay.mjs`. Replay the approved
prototype and final implementation with the same fixture seed, content
profile, target profile, viewport, state, and event sequence. Record structure,
interaction, visual, responsive, accessibility, console, and URL evidence.

A screenshot alone is not acceptance evidence. Visual evidence names the
baseline revision, implementation revision, comparison method, dynamic masks and
tolerance. For each in-scope profile, a verify-phase contract requires a PASS
visual evidence record. WeChat and DingTalk mini-program evidence additionally
requires the platform build/runtime or host result; Web Playwright evidence is
not transferable. Browser-native alert/confirm/prompt is a high-severity UI
fidelity failure.

## Enhanced Feature acceptance binding

For an enhanced Feature Spec, record its current approved `featureSpecDigest` (from validate-feature.mjs) in each acceptance evidence record; bind code candidate SHA as usual. Every active AC requires current PASS evidence, and each declared in-scope profile for that AC requires its own PASS observation. Use `targetProfile` for those checks; for WeChat/DingTalk use `kind: mini-program` and actual observed platform build/runtime or host evidence (not a Web result, not a fixture alone). If the target is unavailable record BLOCKED/NOT_RUN, not PASS. Run `validate-evidence.mjs --file <evidence.json> --candidate <full SHA> --feature-spec <feature-spec.md>` before handing off. Verify UI design scope/replay separately. Revalidate after Spec changes; do not merely relabel earlier observations with the new digest. Legacy and independent Bug evidence retains existing behavior.


## Enhanced Task DAG verification

For task-planning/v1 consume the canonical DAG and approved Spec. Verify taskRef, transitive taskPlanDigest, featureSpecDigest, evidence IDs and actual sourceRevision. Final candidate needs current observations, never relabelled receipts. Use distinct task-scoped evidence IDs with relevant ACs; each declared task AC/profile pair needs an actual current-candidate profile observation in its referenced evidence at Delivery. Feature-wide profile acceptance remains independently checked. Reconcile missing evidence through Build/Tasks. Rerun validate-task-dag.mjs with --feature-spec, repeatable --evidence <index.json> and --frontier; then existing full Feature evidence validator. Coordinator updates existing DAG snapshot if evidence IDs change, using repository candidate/evidence metadata convention; no duplicate DAG or fake candidate. Planning PASS is not test or platform PASS.


## 2026-11-26 Verify implementation contract

### Derived Verification Matrix

Derive rows from canonical contract/diff/candidate: acceptance/regression/MVP ref, SHA, Spec/Task digest, surface/profile, probe, expected durable state, owner, evidence ID/artifact, attempt and reason for omitted surface. Existing report/index only, not new authority.

### Baseline, candidate, and scope freeze

Freeze base/candidate and changed range, applicable contract digests, profile/surfaces, worktree-bound command-policy hash, environment/provider, fixture and baseline. Recheck before first probe and handoff. Drift invalidates affected observations and starts new frontier; never relabel old proof.

### Adaptive verification profiles

Diff-aware scope (diff-aware selection): quick (static/docs-only), targeted (bounded functional/static/integration and required acceptance), full (cross-layer/auth/data/UI/migration/high-risk), regression (original failure, repaired probe, adjacent happy path and same-surface prior baseline). Escalate for uncovered AC/risk; record omitted surface with reason; applicable unavailable surface BLOCKED/NOT_RUN.

### CI observation protocol without a watcher

Read head/base, policy and complete required inventory every bounded poll. PASS requires exact current head and complete successful checks; changing inventory requires two identical completed successful observations. PENDING remains BLOCKED/NOT_RUN with run ID, first/latest observation, poll count/stop/resume. FAIL retains logs; cancellation demonstrably superseded by a newer attempt for same head/provider retained but not current failure; uncertainty BLOCKED/ERROR. NO_CHECKS/ERROR never PASS. If the head or base changes, discard the snapshot and restart. Read [CI observation receipt](references/ci-observation.md) before CI observation or retry.

### Browser, host, and retry lifecycle

Prepare matrix before setup; isolate fixture and retain cleanup/artifacts. Numbered retries keep first failure and reason; transient/incomplete observations may justify retry but never erase failure.

### Resume and handoff integrity

Reload run pointer, immutable tuple, matrix, artifacts and last row. Reuse PASS only when candidate/base, contract digests, profile/surface, environment/fixture and policy match; rerun affected frontier otherwise. Handoff same candidate/index, AC/profile coverage, blocked/omitted checks, docsImpact and retry history. No formal state mutation.

### Failure and return matrix

Reproducible defect → dev-build; unknown root cause → dev-debug; contract/profile/Task drift → owner; missing access/host/service → BLOCKED/NOT_RUN with prerequisite/owner; doc edits → dev-doc; complete unchanged candidate → dev-review.


## Review handoff (approved 2026-11-26)

For new committed delivery candidates retain a single envelope in the existing
evidence.json, with an evidence array and verificationHandoff object. No second
evidence authority. The Agent derives acceptanceMatrix from the canonical
Spec/DAG/Bug/MVP and the observations. Each row has id, required, acceptanceRefs,
evidenceIds, and reason for an omitted/optional surface. Record runId,
repositoryId, profile, contracts (applicable featureSpecDigest, aggregate
taskPlanDigest, bugDigest, mvpDigest, prototypeBaselineDigest), policyDigest,
environmentDigest and baseline (null or retained ref and digest; mandatory for
regression). The aggregate taskPlanDigest is contractDigest(Object.fromEntries(
taskPlanDigests(dag))); use the canonical Feature validator digest (or exact
Spec bytes for legacy); bugDigest is SHA-256 of canonical Bug Record bytes.
Use contracts/review/review-contract.mjs --mode freeze --file <draft-index> --root
<project> --base <full-sha> --candidate <full-sha> to compute the actual
merge-base, full Git object diff fingerprint and evidence digest. Capture stdout
into a new temporary file and replace the intended evidence index only after
validation, not into its input. Run validate-evidence.mjs as before. The
enhanced handoff is required for new delivery-intent runs; legacy retained
records without this envelope stay readable. An explicit standalone review
without executable evidence cannot authorize shipping. Do not add test runs
just to satisfy Review; hand off the same observed index and explain omissions.


## Candidate-bound CI observation receipt

Optional verify-ci/v1 ciObservation belongs to single verificationHandoff, never a CI store. Bind provider/base/candidate, chronological distinct observations, complete required inventory, run IDs, snapshot digest, poll/stop and non-PASS resumeAction. PASS requires two consecutive identical complete successful snapshots for same candidate/base and stable run identity. Missing/drift/incomplete blocks. Only transient-provider or queue FAIL/ERROR receives one automatic retry via classifyVerificationRetry, preserving source/result history; other failures route owner; unknown effect inspect first, pending observe not resubmit. validate-evidence.mjs validates receipt. Legacy handoffs readable, not bypass. Read [CI observation receipt](references/ci-observation.md) before receipt/CI/retry.

## ADR-0015 Bug v2 verification

For dev-debug/v2, keep original source/fix evidence in canonical Bug Record
and retain original Verify CI index if applicable. Freeze candidate and use
regression profile; repeat all required fix scenarios on candidate with
unchanged scenario definition and fresh IDs when SHA changes. Exact still
current fix-SHA receipts can be reused, not relabelled. Put IDs in Bug
candidateEvidenceRefs before freezing bugDigest and single existing
verificationHandoff; update Bug Record atomically, then freeze and Review.
Run validate-evidence.mjs --file <index> --candidate <SHA>
--bug-record <bug-record.md> [--origin-index <original-index>]. Retained
receipts are not live execution. Never use v1 to bypass new v2 delivery.
For CI verify-ci/v1 keep chronological distinct observations, same base and
stable run identity for PASS, and actual retryHistory (source/result run
IDs/timestamps, classification, automatic or approval); only one automatic
transient-provider/queue FAIL/ERROR retry. Unknown effect is inspect first,
pending is bounded observation, not resubmission.

## ADR-0016 documentation/context handoff

ADR-0016: verify required documentation categories against the actual candidate, including references, API examples and approved contracts; retain candidate-bound PASS evidence IDs with docCoverage.categories and docCoverage.paths for docAudit. Route edits to dev-doc maintain; never promote a stale document or prior candidate result.

## Visual Verification Projection

When verification spans multiple scenarios, states, candidates, or recovery paths, read [visual-reasoning.md](../../protocols/visual-reasoning.md) and emit a `purpose=verify` state, sequence, or timeline artifact. Bind the artifact to the current candidate and evidence references; a candidate or evidence change makes the projection stale. The diagram is a read-only explanation of the verification surface and cannot turn `NOT_RUN`, `BLOCKED`, or an unobserved result into `PASS`.
