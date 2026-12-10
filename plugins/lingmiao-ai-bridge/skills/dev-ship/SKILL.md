---
name: dev-ship
description: 完成已验证的 Feature 或 Bug 交付，执行发布检查、明确审批、发布或创建 Pull Request、冒烟测试和文档同步。在 dev-review 之后使用，或用于带有当前 Review Record 的正式发布交接。
metadata:
  stage: delivery
  inputs: feature-or-bug, verification-evidence, review-record, task-dag, project-context
  outputs: delivery-record, release-or-pr-evidence
  statusAuthority: Plane / Agent-OS
---

# Dev Ship

## Interaction and reference loading

Follow the shared [clarification protocol](../../protocols/requirement-clarification.md) and [host adapters](../../protocols/host-adapters.md). Routine authorized work proceeds without repeated questions. For a real choice, mandatory input or approval use actual host `AskUserQuestion` or a verified equivalent (2–4 options, recommendation, Other); otherwise use conversation. Never fake approval; route business/architecture decisions to their owner. Visual Companion is optional for useful visual decisions, with separate consent before launch; it is not execution evidence or approval. Retain decision pointers in the existing checkpoint/handoff.

Start with SKILL.md. Read only the linked reference whose trigger applies, **before** executing that branch; do not preload all references or source-record.md. Core gates remain mandatory. References supplement, never replace, canonical contracts, evidence, provider policy or authority.

## Purpose and boundary

`dev-ship` is the final delivery gate in the native AIB path.

```text
dev-build → dev-verify → dev-review → dev-ship
```

It turns a verified Feature or Bug into a reviewable delivery record, a pull
request or an explicitly approved release, and a post-publish smoke result. It
does not reimplement `dev-verify`, create a second task tracker, or change the
Feature Spec, Bug Record, or Task DAG authority. Plane / Agent-OS remains the
formal task and Bug state authority.

A delivery may be stopped with `BLOCKED` when evidence is missing, a required
approval is absent, CI is red, the branch is stale, or the release target is
not identified. Do not report success because a command was invoked.

## Activation and required inputs

Use this skill when the user asks to ship, publish, open a PR, prepare a release,
or complete a delivery handoff after verification. Read the complete inputs
before mutating a remote branch:

- Feature Spec or Bug Record and all referenced prototype, architecture, and
  project-context sources
- the one authoritative Task DAG and its `statusAuthority`
- `dev-verify` evidence index, including formatter, lint, typecheck, tests,
  build, browser, integration, and visual checks that apply
- a Review Record for the exact delivery candidate, plus the preceding record chain
  when it is incremental; consume PASS or a documented approved WAIVED only
- current Git branch, merge base, commit, worktree status, remote and release
  configuration
- `docsImpact` decisions and existing release, API, deployment, or security
  documentation

A task without a Feature Spec or Bug Record is not silently promoted to a
Feature. Create the missing project or Bug context through `dev-doc` or
`dev-debug`, then return here.

## Delivery record contract

Use the repository's existing delivery record location. When none exists,
for a single identified Feature write `docs/features/<feature-slug>/delivery.md` (or `delivery/<delivery-id>.md` for multiple distinct deliveries); for independent Bug or cross-Feature delivery use `docs/delivery/<feature-or-bug-slug>.md` or the established project location. Follow `../../protocols/runtime-storage.md`, update existing canonical records in place and preserve history. Keep one record per delivery,
with exactly one canonical fenced `json` contract block and human-readable
observations around it. An existing canonical `.json` record is also supported.
Do not maintain two independent copies of delivery state.
Read [delivery record format](references/delivery-record-format.md) when constructing or troubleshooting the canonical record.

For `approval: granted`, include an `approvalRecord` with `approvedBy`,
`approvedAt`, `scope`, `candidate`, `target`, `targetRef`, and optional
`expiresAt`. Approval binds the exact SHA and target identifier; Review WAIVED
still consumes its own retained waiver and does not replace release authority.

The body records the checks, exact commands or platform actions, actor and
UTC timestamp, resulting commit or PR, smoke-test scope, documentation changes,
remaining notes, and the next owner. Keep credentials, tokens, and private
transcripts out of the record.

Follow `../../protocols/runtime-storage.md` for evidence retention. The delivery
record must reference retained verification and Review Records (including the
incremental review chain), not only ignored `.aib-runtime` files on this machine.
Use the existing project/CI/PR artifact convention, preserve `sourceRevision`,
and identify any remaining local-only raw data and artifact retention limits.

`status` is a local evidence snapshot. Formal task or Bug state is updated in
Plane / Agent-OS through its existing integration and is never inferred from
this file. Use only the AIB status vocabulary. `PASS` requires all applicable
gates to have evidence. `SKIPPED` and `NOT_RUN` require a reason. `BLOCKED`
requires the condition and the exact resume step.

## Installed delivery gate

When an enhanced Feature declares an in-scope Web prototype, delivery requires candidate-bound `visual-fidelity` PASS evidence containing the retained `visual-loop.json` bundle. The installed validator recomputes the artifact-backed comparison, approval and case-review coverage; missing/changed/failed evidence blocks. For applicable legacy/MVP/Bug UI changes apply [the fidelity loop](../../protocols/prototype-visual-fidelity.md) and retain the same evidence before declaring delivery ready. No Web evidence substitutes for mini-program host verification. Backend-only work is unchanged.

Before reporting a successful delivery, run:

```bash
node "<plugin-root>/contracts/delivery/validate-delivery.mjs" --file <delivery.md> --root <project-root> --candidate <full-sha>
```

Repeat `--previous <project-relative-review.json>` for the complete incremental
Review chain. The CLI loads the canonical Feature Spec and Task DAG (or the repaired Bug
Record), then the retained Review and evidence indexes. It derives required
acceptance IDs from the Feature Spec, so omitting `acceptanceRefs` cannot waive
requirements. Feature delivery checks the DAG owner, complete task coverage and
execution evidence. Bug delivery binds the Bug identity, fix commit and regression
evidence without inventing a Feature DAG. It then checks
the actual Git changed-file inventory, candidate identity, accepted Review,
required evidence, acceptance mapping, attachments, target outcome and scoped
approval. Release/deploy also requires passing target smoke evidence. Missing
Git history blocks validation; fetch the named history through the project's
normal Git workflow and retry without changing the evidence.

All contract refs, `reviewRef`, `evidenceRefs` and prior Review paths are project-relative
persistent files. Artifact paths are relative to their evidence index. Symlinks,
path escapes and ignored runtime data are refused. The validator does not fetch
external URLs: remote-only attachment access is `NOT_RUN` and blocks this gate.
Retain a sanitized local CI/observation snapshot and keep its durable URL as a
pointer in the record. Do not copy credentials or raw private payloads.

`validateDeliveryRecord` is a structural helper; its empty errors array alone is
not delivery acceptance. The CLI uses `validateDeliveryPackage` for the complete
read-only gate and returns nonzero for any recorded non-PASS delivery outcome.
Incremental predecessors must be actual Git ancestors of their candidates. Explicit `--root` cannot be replaced by another project in the
environment. Formal Plane / Agent-OS status and real-host verification remain
`NOT_RUN`; business truth and approval authority still require the host to check
the named source. It validates observed records, never performs a PR, release,
deploy or formal task-state update.

## Preflight gates

Run these gates in order and record each result.

1. **Scope and authority**
   - Confirm the delivery refers to one Feature or Bug and to existing Task
     refs. Ensure no untracked formal task state was created.
   - Confirm the source commit, branch, merge base, and worktree are the
     intended ones. Stop if another contributor's changes would be overwritten.
2. **Verification evidence**
   - Read `dev-verify` evidence rather than rerunning blindly.
   - Require PASS for every check applicable to the Feature or Bug. Record
     `SKIPPED`, `NOT_RUN`, or `BLOCKED` with a reason and owner when a check is
     intentionally absent.
   - A failed or missing security, migration, data-integrity, browser, or
     release-critical check blocks delivery unless the project owner records an
     explicit exception in the existing authority system.
3. **Review Record and candidate identity**
   - Resolve the exact candidate SHA and validate the Review Record with
     `node "<plugin-root>/contracts/review/validate-review.mjs" --record <review.json>
     --candidate <sha>`; repeat `--previous <previous-review.json>` for the
     preceding chain back to the initial review when incremental. The validator
     ships in the plugin and is read-only.
   - Require matching sourceRevision and commit/range scope, complete coverage,
     and PASS or explicit WAIVED with reason, scope, approver and time. An expired
     waiver, missing/failed/blocked record or a stale SHA blocks delivery.
   - Review approval is evidence, not release authorization; verify the recorded
     approval in the existing project authority.
   - Do not repeat a full repository Review. If the candidate changed, return
     to dev-verify/dev-review for the new diff and affected paths, linking the
     preceding record with previousReviewId, baseReviewId and changedSince.
   - Preserve unrelated work and resolve a stale base before validation.
4. **Documentation and release metadata**
   - Audit the frozen candidate with dev-doc publish. Before target, run validate-doc-impact check against the retained candidate evidence. If a necessary README, CHANGELOG, ADR, API, operations or security correction is found, return to maintain and refreeze.
   - Validate version, migration notes, feature flags, configuration and
     rollback instructions when they are part of the target.
5. **Approval and target**
   - Identify the exact PR, release, deploy, or handoff target.
   - Ask for confirmation before an irreversible publish, production deploy,
     migration, tag, force push, or other privileged action. A normal PR on the
     user's named branch may proceed when the request explicitly authorizes PR
     creation.
   - Show scope, changed files, target, checks, and side effects before asking.

## Review and release procedure

Choose smallest authorized target, no hidden upstream /ship, /review or /qa. Read [target procedures](references/target-procedures.md) before PR, release, deploy or handoff.

### Pull request target

Push named branch without force unless explicit safe force-with-lease authorization. PR includes Feature/Bug/Task refs, candidate SHA, evidence/Review, docsImpact, rollback/migration, risks/reviewers. Recheck actual head and CI. Red required check BLOCKED/FAIL. Do not merge unless explicitly requested in current instruction and policy permits.

### Release or deploy target

Exact version/environment/artifact, migration order, rollback and scoped approval; existing reversible/staged rollout preferred. Capture observed version/digest/deployment/operator; no invented release tool.

### Handoff target

Use /aib:handoff with delivery record, exact next action, blocked checks; not another state ledger.

## Smoke test and closure

Smallest meaningful smoke on actual target (API/CLI/worker/browser/business; Playwright where applicable), bind env/URL/command/version/SHA/artifact. Missing test NOT_RUN/BLOCKED with resume; release/deploy requires target PASS. Link receipts, docs, migration/rollback IDs, risk/owner; authorized Plane/Agent-OS integration only for formal state.

## Failure handling

If a gate fails, preserve the evidence and route the work back to the narrowest
owner:

- missing behavior or acceptance → `dev-refine` or `dev-spec`
- missing or stale Task DAG → `dev-tasks`
- code or test failure → `dev-build`
- root-cause uncertainty or regression → `dev-debug`
- incomplete verification evidence → `dev-verify`
- missing, stale, failed, or invalid Review Record → `dev-review`
- project context or documentation ambiguity → `dev-doc`

Do not erase a failed attempt or rewrite PASS over it. A later successful run
must reference the failed evidence and the corrective commit.

## Completion checklist

Delivery receipt must contain scope/refs, source and target revisions/branch/env/actor, applicable preflight, candidate-bound Verify/Review and approval/side effects, target link, smoke/docs, risks/owner/resume. Report observed URL/identifier and checks; never claim unperformed merge/deploy/release.


## Upstream capability closure

One bounded sequence: preflight → candidate → review → documentation → target → wait → smoke → receipt → retrospective. Record observed phase results in existing record. Drift → refreeze and Verify/Review; unresolved candidate docAudit blocks target. Wait with exact head, PR/run IDs, bounded timeout/resume; pending never PASS. Receipt links actual outcomes, retrospective sanitized/actionable. Version and CHANGELOG follow project release policy, release-only changes deferred for PR.

### Automation and recovery boundary

Host uses existing Git/PR/CI/release tools, no watcher/detached runner/automatic rollback. Resume via /aib:handoff and immutable candidate/phase/receipt; inspect remote before retry; no blind replay. Real host behavior separately verified.

## Enhanced Feature delivery

For enhanced Specs, the delivery gate also checks the exact Spec content against the DAG binding, Review Record and current acceptance evidence including required target profiles. Use the existing retained artifacts and candidate-bound Review, not a new delivery ledger. A stale/missing digest or profile evidence is BLOCKED; route to Spec/Tasks/Verify/Review as appropriate. Do not replace evidence with a copied digest or claim Web success as a mini-program runtime result. Legacy and independent Bug delivery remain compatible.


## Enhanced Task plan delivery

For task-planning/v1 use existing validate-delivery.mjs on the canonical DAG and retained current candidate evidence package. Each active PASS needs actual referenced IDs bound to current taskRef, transitive taskPlanDigest and Spec digest; full Feature AC/profile acceptance and current Review remain separate gates. Historical task-local receipts are not relabelled. Do not close formal tasks or claim remote dispatch without authorized integration.

## Enhanced Verify/Review delivery binding

New delivery-intent candidates use the verificationHandoff in the retained
evidence index and the immutable reviewTuple in Review Record. Before any
approval or publish, validate the exact candidate and full delivery range
using validate-review.mjs --record <review.json> --candidate <sha> --evidence
<evidence.json> --root <project> (all --previous records as applicable).
validate-delivery.mjs rechecks the actual Git objects, authoritative contract
digests, retained Verify handoff and historical Review scope. Additional
evidence outside the reviewed index is ship-only smoke, not replacement
acceptance evidence. A stale/missing binding returns to Verify/Review.
Read-only legacy historical records remain compatible; do not create new
legacy records to evade the enhanced gate.


## Delivery Candidate v2 and idempotent operations

Existing canonical record with dev-ship/v2 for new enhanced runs, historical v1 readable, not bypass. Freeze repo/head/base, base/merge-base/candidate SHA, tree/range fingerprints, Feature/Task/Verify/Review/policy/environment digests and deterministic candidateId before mutation. All receipts bind candidate; drift → Verify/Review.

Operation key: `shipRef/candidateId/target/environment/operation`. Before write inspect remote by key and exact revision: zero matches permits one create/submit; one exact match resume/update; multiple, lookup/permission error or ambiguous timeout → BLOCKED/UNKNOWN, never “not found.” Retry same key preserving first observation. Success needs observed remote ID; unknown needs resume. Read [candidate and provider receipts](references/candidate-and-provider-receipts.md) before remote writes or ambiguous-result recovery.

## Adaptive target policy

Select smallest of pr, merge, release, deploy-test, deploy-canary, deploy-prod, handoff by request/policy/risk. Reversible → PR/CI, ordinary → targeted/test, cross-boundary API/data/auth/runtime/migration → strict/staging/canary, irreversible/trust → adversarial + verified rollback. Risk doesn't grant authority. Merge/release/migration/production/rollback require explicit approval.

## GitHub and CNB provider boundary

Configured GitHub/CNB execute, not state authority. GitHub PR/check/merge/tag/release; CNB build/test/publish/deploy only per policy. Existing cnb-setup and Review Runner setup path; official installed CNB CLI first, documented API explicit fallback. No scheduler/watcher. Record provider/operation/candidate/request/run/artifact/env/revision/status/time/evidence; unknown is not success.

## CI observation, diagnosis and bounded retry

CI is a deterministic observation gate with an Agent-led bounded wait:

- reread candidate head and base before and after observation;
- include required and currently visible checks;
- preserve `PASS`, `PENDING`, `FAIL`, `NO_CHECKS`, `ERROR` and
  `UNKNOWN` distinctly;
- require a stable successful observation according to project policy;
- record first observation, last observation, polls, stop condition and resume
  action.

The Agent may classify failures and propose the next route. It cannot convert
its diagnosis into a passing check. By default, only a transient provider or
queue failure receives one automatic retry; a second retry needs explicit
approval. Code/test, migration, security, policy, authentication, permission,
schema, unknown and head-drift failures route to the owning stage or remain
blocked. A timeout first goes to inspect, never to blind resubmission.

## Release, migration, rollout and rollback

Read [release and rollback](references/release-and-rollback.md) before release/version/tag, migration, staging/canary/production or rollback. Inspect existing exact results, stop on drift; audit docs every Ship/rerun. Migration retained plan/digest, compatibility/dry-run, lock/backup and forward/rollback strategy; irreversible explicit approval and backup/PITR or staged recovery. Prefer expand → migrate → verify → contract, no silent down migration. Staging/canary/prod separate; exact candidate/artifact/deployment/env and health/business smoke PASS; old HTTP 200 not proof. Rollback explicit: retain failure, inspect landed merge shape; protected branch revert PR. Conflict/unknown shape/failed deployment/unverified health → ROLLBACK_PENDING, no force push or false recovery.

## Formal status and memory closure

The delivery record stores observed evidence and external receipts. Plane /
Agent-OS remains the authority for formal Feature, Bug and Task state. Existing
integrations may update that authority using an idempotency key, but a missing
or failed external update is `NOT_RUN` or `BLOCKED`, never inferred PASS.
Octop Memory receives only a sanitized delivery retrospective and actionable
learning pointer after the receipt; it does not participate in release gates
and is not a second delivery ledger.

## v2 validation

Before reporting a v2 delivery as complete, run the existing delivery package
gate. It additionally validates the candidate digest, operation idempotency,
candidate-bound CI observations, migration receipts, rollout revision and
rollback evidence. The validator remains read-only: it plans and validates
operations but does not create PRs, submit CNB jobs, deploy, migrate or update
formal task state.

## ADR-0015 Bug delivery

New dev-ship/v2 Bug-only delivery requires dev-debug/v2. Historical v1
packages remain readable under original equality rules. Validate actual Git
source -> fix -> candidate ancestry, retained immutable CI origin and
independent architecture review report bytes when present, current candidate
regression evidence, one Verify handoff with bugDigest and corresponding
Review tuple. Do not require historical fix SHA to equal final candidate or
restamp its evidence; after history rewrite re-establish chain explicitly.
Required checks cannot be waived by a Bug Record.

## ADR-0016 documentation/context handoff

ADR-0016: before freezing, delegate necessary factual docs changes to dev-doc maintain. After freeze request read-only publish audit; every new dev-ship/v2 PASS record embeds docAudit and passes validate-doc-impact and validate-delivery package checks. Do not mutate remote target with an unresolved required audit; if docs change, refreeze and rerun applicable Verify/Review. Version/CHANGELOG history and remote actions remain Ship-owned; historical records without docAudit are not new delivery evidence.
