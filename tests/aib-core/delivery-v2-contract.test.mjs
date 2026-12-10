import test from 'node:test';
import assert from 'node:assert/strict';
import {
  candidateDigest,
  makeIdempotencyKey,
  classifyRetry,
  deliveryV2Errors,
  deliveryV2BindingErrors,
  contractDigest
} from '../../plugins/lingmiao-ai-bridge/contracts/delivery/delivery-contract.mjs';

const candidate = {
  repositoryId: 'owner/repo',
  branch: 'feature/example',
  baseBranch: 'main',
  baseSha: '1'.repeat(40),
  mergeBaseSha: '2'.repeat(40),
  candidateSha: '3'.repeat(40),
  treeDigest: '4'.repeat(64),
  diffDigest: '5'.repeat(64),
  verifyHandoffDigest: '6'.repeat(64),
  reviewTupleDigest: '7'.repeat(64),
  policyDigest: '8'.repeat(64),
  environmentDigest: '9'.repeat(64)
};
candidate.candidateId = candidateDigest(candidate);

test('delivery candidate digest is canonical and stable', () => {
  assert.equal(candidateDigest({...candidate}), candidate.candidateId);
  assert.equal(candidateDigest({...candidate, candidateId: 'ignored'}), candidate.candidateId);
});

test('delivery operation key is deterministic', () => {
  assert.equal(
    makeIdempotencyKey({
      shipRef: 'SHIP-1',
      candidateId: candidate.candidateId,
      target: 'deploy-test',
      environment: 'staging',
      operation: 'deploy'
    }),
    `SHIP-1/${candidate.candidateId}/deploy-test/staging/deploy`
  );
});

test('only transient provider failures receive one automatic retry', () => {
  assert.equal(classifyRetry({errorClass: 'transient-provider', attempt: 1}).automatic, true);
  assert.equal(classifyRetry({errorClass: 'transient-provider', attempt: 2}).automatic, false);
  assert.equal(classifyRetry({errorClass: 'code-or-test', attempt: 1}).next, 'route-owner-or-approval');
  assert.equal(classifyRetry({errorClass: 'unknown', attempt: 1}).next, 'BLOCKED');
});

test('v2 delivery rejects drifted source and malformed receipts', () => {
  const record = {
    contractVersion: 'dev-ship/v2',
    shipRef: 'SHIP-1',
    sourceCommit: candidate.candidateSha,
    target: 'deploy-test',
    phase: 'target',
    candidate,
    operations: [{
      operationId: 'OP-1',
      operation: 'deploy',
      provider: 'cnb',
      environment: 'staging',
      candidateId: candidate.candidateId,
      idempotencyKey: makeIdempotencyKey({
        shipRef: 'SHIP-1',
        candidateId: candidate.candidateId,
        target: 'deploy-test',
        environment: 'staging',
        operation: 'deploy'
      }),
      status: 'UNKNOWN',
      observedAt: '2026-11-26T00:00:00Z',
      resumeAction: 'inspect before retry'
    }]
  };
  assert.deepEqual(deliveryV2Errors(record), []);
  assert.match(deliveryV2Errors({...record, sourceCommit: 'a'.repeat(40)})[0], /sourceCommit/);
  assert.match(deliveryV2Errors({...record, operations: [{...record.operations[0], idempotencyKey: 'wrong'}]})[0], /idempotency/);
  const unsafePass = {...record, status: 'PASS', target: 'deploy-prod', approval: 'not-required', targetVerdict: 'DEPLOYED_AND_VERIFIED'};
  assert.match(deliveryV2Errors(unsafePass).join(' '), /granted approval/);
  assert.match(deliveryV2Errors({...unsafePass, approval: 'granted'}).join(' '), /PASS rollout/);
});


test('v2 delivery candidate is bound to retained Verify and Review records', () => {
  const handoff = {
    verificationHandoff: {
      contract: 'verify-handoff/v1',
      repositoryId: candidate.repositoryId,
      baseSha: candidate.baseSha,
      mergeBaseSha: candidate.mergeBaseSha,
      candidateSha: candidate.candidateSha,
      diffDigest: candidate.diffDigest,
      profile: 'core',
    },
  };
  const review = {
    reviewTuple: {
      contract: 'review-tuple/v1',
      repositoryId: candidate.repositoryId,
      baseSha: candidate.baseSha,
      mergeBaseSha: candidate.mergeBaseSha,
      candidateSha: candidate.candidateSha,
      diffDigest: candidate.diffDigest,
      verificationProfile: 'core',
      verifyHandoffDigest: contractDigest(handoff.verificationHandoff),
    },
  };
  const bound = structuredClone(candidate);
  bound.verifyHandoffDigest = contractDigest(handoff.verificationHandoff);
  bound.reviewTupleDigest = contractDigest(review.reviewTuple);
  const record = { contractVersion: 'dev-ship/v2', candidate: bound };
  assert.deepEqual(deliveryV2BindingErrors(record, { handoff, review }), []);
  assert.match(deliveryV2BindingErrors(record, { handoff: undefined, review })[0], /retained Verify/);
  assert.match(deliveryV2BindingErrors({ ...record, candidate: { ...bound, diffDigest: 'a'.repeat(64) } }, { handoff, review }).join(' '), /does not match retained Verify handoff/);
  assert.match(deliveryV2BindingErrors({ ...record, candidate: { ...bound, reviewTupleDigest: 'b'.repeat(64) } }, { handoff, review }).join(' '), /reviewTupleDigest/);
});
