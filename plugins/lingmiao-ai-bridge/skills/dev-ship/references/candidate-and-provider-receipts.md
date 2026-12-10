# candidate and provider receipts

**Load trigger:** Read before remote mutation, provider operation or ambiguous-result recovery.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

## Delivery Candidate v2 and idempotent operations

New delivery-intent runs use the existing canonical delivery record with the
optional `dev-ship/v2` contract. Legacy `dev-ship/v1` records remain
readable. Do not create a second ship ledger, CI database, or release state
store.

The v2 record freezes one immutable Delivery Candidate before any remote
mutation:

- repository and head/base branch identity
- base SHA, merge-base SHA and candidate SHA
- Git tree and range fingerprints
- Feature Spec, Task Plan, Verify Handoff and Review Tuple digests
- delivery-policy and environment digests
- a deterministic `candidateId`

Every PR, merge, release, CNB build, artifact, deployment, migration and
rollback receipt must point to this same candidate. A candidate or policy drift
returns to Verify/Review; it never reuses the old PASS.

Each remote operation is recorded in the same delivery record with an
idempotency key:

`shipRef/candidateId/target/environment/operation`

Before a write:

1. inspect the remote target by the idempotency key, candidate SHA, branch,
   tag, artifact or deployment revision;
2. zero matches permits one create or submit;
3. one matching object is resumed or updated;
4. multiple matches, lookup failure, permission failure or an ambiguous timeout
   is `BLOCKED` or `UNKNOWN`, never “not found”;
5. a retry keeps the same idempotency key and first preserves the remote
   observation.

A successful operation requires its observed remote identifier. An unknown
operation requires a concrete resume action. Do not create a PR, submit a CNB
job, publish a tag, or deploy again solely because the local session stopped.

## Adaptive target policy

Select the smallest complete target from the request, project policy, candidate
risk and existing provider configuration:

`pr`, `merge`, `release`, `deploy-test`, `deploy-canary`,
`deploy-prod`, or `handoff`.

Risk affects depth, not authority:

- low-risk reversible work may use lightweight review and a PR/CI path;
- ordinary features and Bugs use targeted review and the project test path;
- public APIs, persistent data, permissions, shared runtime, migrations and
  production core paths require strict review, staging and an appropriate
  canary;
- destructive, irreversible or trust-boundary changes require adversarial
  review, explicit approval and a verified rollback path.

Merge, release, migration, production deployment and rollback remain explicit
approval gates. A risk profile cannot create authority that the caller did not
grant.

## GitHub and CNB provider boundary

GitHub and CNB are execution providers, not AIB state authorities. The host
Agent uses the project's already configured provider and records normalized
observations in the delivery receipt.

GitHub owns PR, check, review, merge, tag and release observations. CNB may
perform build, test, image build, OCI publication, staging/canary/production
deployment and status inspection when the project policy enables it. Existing
CNB Review Runner and cnb-setup contracts remain the only CNB setup path.
Do not introduce a permanent runner, scheduler or background watcher.

Provider receipts must include provider, operation, candidate SHA, request
digest, run/job/pipeline identifier, artifact or deployment digest, target
environment, observed revision, status, timestamp and evidence reference.
Use the installed official CNB CLI first; use the documented API only as an
explicit fallback. Unknown CLI/API results are not success.
