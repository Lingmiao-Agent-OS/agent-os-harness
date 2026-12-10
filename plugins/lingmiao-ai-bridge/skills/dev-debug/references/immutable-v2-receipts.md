# immutable v2 receipts

**Load trigger:** Read before constructing or reconciling v2 receipts, candidate handoff, regression definitions or repair history.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### One record, explicit identities

Preserve v1 fields and add these v2 fields to the same JSON projection:

- repositoryId (canonical owner/repository), diagnosisProfile, profileReason;
  formalRef: {system: Plane | Agent-OS, id} or null for an explicitly local
  provisional Bug; failureOwnership: introduced | pre-existing | external |
  unknown. Read formal tracker and existing Bug Record before creating;
  normalized symptom/component/source fingerprint only suggests matches.
- sourceCommit: original immutable failing Git SHA; fixCommit: actual
  root-cause fix SHA or null; candidateSha: frozen proposed final SHA or null.
  Never restamp source/fix history. Before delivery verify actual ancestry
  source -> fix -> candidate; if rewritten, retain old chain and re-establish
  verified chain under explicit approval. Freeze code before generating
  candidate receipts, retain reports in separate evidence commit or durable
  PR/CI attachment with locally retained sanitized index for Ship; no SHA
  self-reference. Do not make an evidence-only commit silently become candidate.
- originObservationRef: {kind: evidence, evidenceId} for direct observed
  failure (null ID when blocked before observation); for Verify CI use
  {kind: verify-ci, evidenceId, indexRef, handoffDigest, repositoryId, provider,
  baseRef, candidateSha, runId, observedAt, snapshotDigest, checkName}.
  indexRef is retained project-relative evidence index. handoffDigest is
  contractDigest of original verificationHandoff, not just check status.
  Original CI evidence has ci.provider/runId/headSha/checkName and actual
  FAIL observation. Never replace historical receipt after retry.
- hypotheses entries {id,cause,prediction,state} with state
  pending/confirmed/refuted/inconclusive; probes entries
  {id,hypothesisId,variable,prediction,evidenceIds,conclusion}. confirmedHypothesisId
  points to a confirmed hypothesis with confirmed observed single-variable
  probe; otherwise null.
- regressionPairs entries {mode: test|replay, definition, redEvidenceId,
  greenEvidenceId}; definition contains scenarioId, testRef, commandOrUrl,
  testDigest, fixtureDigest, expectationDigest, resetDigest. Use SHA-256 of
  actual test/fixture/expected assertion/reset definitions and canonical
  regressionDefinitionDigest(definition) from debug-contract.mjs.
  Retain a pending red pair with greenEvidenceId:null until observed green.
  A replay alternative requires reason and limit (missing correct public
  seam, CLI/compiler or other exact observable invariant); no broad test
  waiver. If test was added on failing SHA, capture isolated overlayDigest.
- Every v2 evidence carries debug:{roles,scenarioId,definitionDigest,
  overlayDigest?,failureFingerprint?,context?}. Roles: original-failure,
  minimal-repro, red-regression, probe, green-regression, original-replay,
  adjacent, cleanup, repair-attempt. Multiple roles may share a real
  observation; original/minimal/red FAIL retain failureFingerprint of normalized
  actual failure. Red must match the original failure fingerprint or record
  failureEquivalence:{originalEvidenceId,reason,evidenceIds} linking observed
  causal probes when the regression uses a different surface. Preserve same command/kind/scenario definition for red/green
  and original/replay. ReproductionEvidence binds source, regressionEvidence
  binds fix, attemptEvidence keeps historical observations on actual revisions.
  Required regressions pass; optional omission has required:false and reason.
  Always retain original replay and cleanup (explicit inapplicability if no
  owned temporary state); standard/strict require adjacent passing observation.
- repairAttempts: append {attempt,id,revision,actor,hypothesisId,startedAt,
  finishedAt,outcome,evidenceIds}. Use actual attempted revision, never
  fabricate SHA for an uncommitted change. Record FAIL with observed FAIL,
  BLOCKED with blocker and PASS with green regression and original replay.
  Preserve previous successes/failures in attemptEvidence after a new repair.
  Probe and provider retry attempts are not repair attempts. After three
  consecutive failed repairs, stop with resumeAction containing
  architecture-review; use dev-review/dev-doc for independent boundary review.
  Before further repair record architectureReviews entry {afterAttempt,
  reviewer,approvedBy,approvedAt,evidenceRef,evidenceDigest,decision:replan,
  plan}; evidenceRef is retained, digest hashes actual review bytes. Do not
  reset or renumber attempts. Agent must establish independence and authority;
  validator checks the receipt, not human identity.
- candidateEvidenceRefs: IDs in the single existing candidate Verify index;
  candidate must replay every required repair scenario with matching definition.
  For later candidate use fresh evidence IDs/times; when candidate==fix,
  exact retained same-candidate evidence can be reused if still applicable.
  Do not copy stale evidence. resumeAction: exact next safe action or null.

Run validate-bug-record.mjs with --file and, for Verify CI origin,
--origin-index <retained-original-evidence.json>. Machine-contract PASS is not
live execution. For final candidate use dev-verify regression profile and
validate-evidence.mjs --file <index> --candidate <SHA>
--bug-record <bug-record.md> [--origin-index <original-index>]. Existing
Verify handoff binds Bug Record bytes (bugDigest), current candidate evidence
and matrix; Review/Ship require same tuple. New dev-ship/v2 Bug delivery
requires dev-debug/v2. Historical v1 remains readable, not a fallback for new
delivery. Do not directly route incomplete repair to Ship.
