# target procedures

**Load trigger:** Read before PR, release, deploy or handoff and when recovering a delivery phase.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

## Review and release procedure

Choose the smallest procedure that satisfies the target. Do not invoke an
upstream `/ship`, `/review`, `/qa`, or other flow as a hidden prerequisite.
Those capabilities are absorbed below and are not current AIB routes.

### Pull request target

- Ensure the branch is pushed without force unless the user explicitly
  authorized a safe force-with-lease operation.
- Create or update the PR with a summary, Feature/Bug/Task references,
  verification evidence, docs impact, migration or rollback notes, and known
  risks. Mark unresolved items and required reviewers.
- Do not merge the PR unless the user explicitly requests merge in the current
  instruction and the repository policy permits it. Creating a reviewable PR is
  complete when the PR URL, head commit, checks, and next owner are recorded.
- Recheck CI and required review status when the platform exposes them. A red
  required check leaves the delivery `BLOCKED` or `FAIL`, never `PASS`.

### Release or deploy target

- Confirm the exact version, environment, artifact, migration order, and
  rollback path. Use the project's existing release tool or CI workflow.
- Create tags or publish artifacts only after the approval gate is recorded.
- Prefer a staged or reversible rollout when the project already supports it.
- Capture the resulting version, artifact digest, deployment identifier, and
  operator. Do not invent a release system when the project has none.

### Handoff target

When delivery is intentionally handed to another person or session, use
`/aib:handoff` and link the delivery record. Include the exact next action and
any blocked checks. The handoff is a pointer and narrative, not a duplicate
Feature, Bug, Task, or release state.

## Smoke test and closure

After a PR, release, or deploy is available, run the smallest meaningful
smoke test against the actual target. The test may be an API health request,
CLI invocation, browser journey, worker check, or existing project command.
Use Playwright for browser interaction and visual checks when applicable.
Record environment, URL or command, commit or version, observed result, and
an evidence path. A smoke test that cannot run is `NOT_RUN` or `BLOCKED` with a
resume condition.

Then reconcile the delivery record:

- link the PR, release, deployment, smoke evidence, and documentation changes
- attach the final Git commit and any migration or rollback identifiers
- report remaining notes with owner and follow-up reference
- update Plane / Agent-OS through its normal integration
- leave the Feature or Bug and Task DAG untouched except for references to
  evidence and the formal system's status update

---

## Completion checklist

Before reporting completion, verify that the delivery record contains:

- one Feature or Bug reference and existing Task refs
- source and target commits, branch, target environment, and actor
- every applicable preflight and verification result
- the validated Review Record, its candidate SHA and PASS/WAIVED disposition
- approval and side-effect record
- PR, release, deploy, or handoff link
- smoke-test evidence and documentation synchronization result
- remaining risks, owner, and exact next action

The final response states the resulting URL or identifier, commit, checks,
smoke result, and any blocked or unverified item. It does not claim a merge,
deploy, or release when that action was not performed.

---

## Upstream capability closure

The delivery procedure is a bounded state machine. Each phase is recorded in
the delivery record and can stop without changing Plane / Agent-OS task state.

```text
preflight → candidate → review → documentation → target → wait → smoke → receipt → retrospective
```

- **preflight** records the Feature or Bug, Task refs, source SHA, merge base,
  worktree, verification evidence, Review Record chain, docsImpact, release
  configuration, and target.
- **candidate** freezes the exact commit or PR head. Any later source change
  invalidates the candidate and returns to `dev-verify` and `dev-review`.
- **review** validates the Review Record against the candidate SHA and checks
  complete file coverage. A pending, stale, incomplete, FAIL, BLOCKED, or
  NOT_RUN record blocks delivery.
- **documentation** is read-only on the frozen candidate (ADR-0016). Required edits belong before candidate freeze; if discovered here, refreeze and rerun the applicable Verify/Review. Check all six categories with the candidate-bound docAudit and retain its verification evidence. A required correction or stale audit blocks the target.
- **target** identifies exactly one `pr`, `release`, `deploy`, or
  `handoff` target and records the side effects before approval.
- **wait** binds PR and CI state to the candidate SHA. Capture provider,
  PR/check/run identifiers, first and latest observations, poll count, and
  bounded timeout. Pending checks are `BLOCKED` or `NOT_RUN`, never PASS.
- **smoke** runs the smallest meaningful check against the actual PR, release,
  deployment, or handoff target. Browser checks use Playwright with the same
  credential and artifact rules as `dev-verify`.
- **receipt** stores the final links, commit/version, artifact digest,
  migration and rollback identifiers, smoke evidence, remaining risks, and
  next owner. It is a delivery receipt, not a second task ledger.
- **retrospective** records the outcome, unexpected failures, provider or
  process friction, and one actionable follow-up. Use the project's existing
  retrospective or learning convention, or link the sanitized result to
  Octop Memory. Do not create a new formal task state.

PR delivery uses the repository's native PR API or CLI. The body must include
the Feature/Bug/Task refs, candidate SHA, verification evidence, Review Record,
docsImpact, migration or rollback notes, known risks, and requested reviewers.
The branch is pushed without force unless an explicitly authorized
force-with-lease is required. Recheck the PR head after creation because a
maintainer or automation may have changed it.

Version and CHANGELOG work follows the repository's own release policy. When
the target is a release, record the old and new version, source of the version,
CHANGELOG entry or an explicit `docsImpact: none` reason, migration notes,
feature flags, artifact digest, and rollback command. Do not invent a release
system. When the target is a PR, release-only version changes remain deferred
and are recorded as such.

If a provider, PR API, CI system, deployment target, or retrospective store is
unavailable, preserve the evidence and return `BLOCKED` or `NOT_RUN` with
the exact resume command, owner, and affected delivery phase. Invocation
without an observed result never completes a phase.


### Automation and recovery boundary

The phase sequence is an Agent workflow using the host's existing Git, PR, CI
and release tools. AIB supplies deterministic evidence/Review/delivery gates;
it does not currently ship a background PR watcher, a detached resumable shell
phase runner, automatic rollback, or gstack's global budget/receipt store.
Bounded polling and recovery are performed by the host from the recorded
candidate, phase, observations and exact resume action through `/aib:handoff`.
Before retrying any remote mutation, re-query its current target and receipt;
never replay publish/merge/deploy solely because a local phase was interrupted.
These workflows remain `NOT_RUN` in each real host until separately exercised.
