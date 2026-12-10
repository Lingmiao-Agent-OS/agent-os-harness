# adaptive review receipts

**Load trigger:** Read before independent dispatch, receipt collection or claim reconciliation.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

### Adaptive review depth and dispatch

- lightweight: bounded low-risk change; standards, contract, gate-integrity.
- targeted: ordinary feature/fix; core plus impacted security, testing, docs,
  performance, API, UI, migration or state-machine axes.
- strict: cross-module, public API, persistent data, auth or shared runtime;
  core plus security/testing/docs and independent reviewer evidence.
- adversarial: funds, trust boundaries, destructive operations, irreversible
  data and high-impact changes; strict plus an independent adversarial pass.

Select by actual impact and repository policy, never line count alone. Add
specialists for relevant surfaces; omissions require reasons. Escalate if a
lower profile cannot cover a risk. Gate integrity includes weakened tests,
assertions, validators, approval classes, CI checks, timeouts and safety
policy: a green Verify does not excuse removed protection. Trace sibling
entry points and unchanged consumers. Record reviewer identities, actual
independence (self, fresh-context, distinct-model), provider and executor;
fresh context is not proof of a different model. Send candidate/base, Spec,
DAG, acceptance/evidence summary, rules, axes and read-only file assignment,
not the implementer's transcript. Reviewers cannot dispatch recursive Skills
or modify source, tests, branches, or formal task state. Use host-native
subagents if supported; otherwise explicitly record missing independence
and choose an authorized alternative or BLOCKED. No independent scheduler.

Each reviewer contributes a receipt in the existing Review Record:
id, tupleDigest (contractDigest(reviewTuple)), provider, executor, independence,
status (COMPLETE/PARTIAL/FAILED/BLOCKED/NOT_RUN), paths, axes, claimIds, evidence,
and reason when incomplete. File assignments may overlap; union completed
receipts against the actual candidate, including integration seams. Record
selected/omitted axes and every attempt; a launch receipt is not completion.
The coordinator, not a worker, publishes the sole canonical review.json.
For CNB additionally retain buildId, pipelineId and artifactDigest. Raw
provider receipts stay in .aib-runtime/reviews; only sanitized retained
evidence may support a delivery record.

Resolve each reviewer claim with claimDecisions (reviewerId, claimId,
disposition, reason, evidence and findingId except rejected). Verify the
code path and effect before accepting or rejecting; reconcile conflicting
claims by evidence, not voting. Uncertain/deferred findings remain explicit;
waiver is separate and binds tupleDigest and affected findingIds. Preserve
existing carried/resolved finding semantics; do not hide or downgrade a
blocking finding. Reopened defects keep history and stable linkage. Only
Build owns authorized repairs and file conflict checks. After each bounded
repair batch (default two rounds, then ask/diagnose rather than loop), Verify
refreshes affected evidence and Review rechecks the changed frontier.
Missing executable evidence returns to Verify; unclear root cause Debug;
contract decisions return to the owning stage. No reviewer grants release.
