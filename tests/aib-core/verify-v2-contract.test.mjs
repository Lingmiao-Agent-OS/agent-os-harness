import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ciSnapshotDigest,
  classifyVerificationRetry,
  verificationContractErrors
} from '../../plugins/lingmiao-ai-bridge/contracts/verification/verify-contract.mjs';

const candidateSha = 'a'.repeat(40);
const baseSha = 'b'.repeat(40);
const mergeBaseSha = 'c'.repeat(40);

function observation(runId, observedAt, status = 'PASS') {
  const value = {
    runId,
    observedAt,
    headSha: candidateSha,
    baseRef: 'main',
    status,
    requiredChecks: status === 'NO_CHECKS' ? [] : ['unit'],
    checks: status === 'NO_CHECKS' ? [] : [{
      name: 'unit',
      headSha: candidateSha,
      status: status === 'PASS' ? 'completed' : 'queued',
      conclusion: status === 'PASS' ? 'success' : 'pending'
    }]
  };
  return {...value, snapshotDigest: ciSnapshotDigest(value)};
}

function indexWith(ciObservation) {
  return {
    verificationHandoff: {
      contract: 'verify-handoff/v1',
      candidateSha,
      baseSha,
      mergeBaseSha,
      ciObservation
    }
  };
}

test('candidate-bound CI receipt accepts two identical successful observations', () => {
  const first = observation('run-1', '2026-11-26T00:00:00Z');
  const second = observation('run-1', '2026-11-26T00:00:10Z');
  const ciObservation = {
    contract: 'verify-ci/v1',
    provider: 'github',
    baseRef: 'main',
    headSha: candidateSha,
    status: 'PASS',
    observations: [first, second],
    polls: 2,
    intervalMs: 10000,
    firstObservedAt: first.observedAt,
    lastObservedAt: second.observedAt,
    stopCondition: 'two identical completed observations'
  };
  assert.deepEqual(verificationContractErrors(indexWith(ciObservation), {candidate: candidateSha}), []);
});

test('CI receipt rejects stale heads and unstable PASS snapshots', () => {
  const first = observation('run-1', '2026-11-26T00:00:00Z');
  const second = {...observation('run-2', '2026-11-26T00:00:10Z'), snapshotDigest: 'd'.repeat(64)};
  const ciObservation = {
    contract: 'verify-ci/v1',
    provider: 'github',
    baseRef: 'main',
    headSha: candidateSha,
    status: 'PASS',
    observations: [first, second],
    polls: 2,
    intervalMs: 10000,
    firstObservedAt: first.observedAt,
    lastObservedAt: second.observedAt,
    stopCondition: 'two identical completed observations'
  };
  const errors = verificationContractErrors(indexWith({
    ...ciObservation,
    observations: [first, {...second, headSha: 'e'.repeat(40)}]
  }), {candidate: candidateSha});
  assert.match(errors.join(' '), /candidate-bound|snapshot digest|identical/);
});

test('only transient provider and queue failures receive one automatic retry', () => {
  assert.equal(classifyVerificationRetry({status: 'ERROR', errorClass: 'transient-provider', attempt: 1}).automatic, true);
  assert.equal(classifyVerificationRetry({status: 'ERROR', errorClass: 'queue', attempt: 2}).automatic, false);
  assert.equal(classifyVerificationRetry({status: 'FAIL', errorClass: 'code-or-test', attempt: 1}).next, 'route-owner-or-approval');
  assert.equal(classifyVerificationRetry({status: 'UNKNOWN', errorClass: 'head-drift', attempt: 1}).next, 'BLOCKED');
});

test('non-PASS CI receipt requires a concrete resume action', () => {
  const pending = observation('run-pending', '2026-11-26T00:00:00Z', 'PENDING');
  const ciObservation = {
    contract: 'verify-ci/v1',
    provider: 'github',
    baseRef: 'main',
    headSha: candidateSha,
    status: 'PENDING',
    observations: [pending],
    polls: 1,
    intervalMs: 5000,
    firstObservedAt: pending.observedAt,
    lastObservedAt: pending.observedAt,
    stopCondition: 'bounded timeout'
  };
  assert.match(verificationContractErrors(indexWith(ciObservation), {candidate: candidateSha}).join(' '), /resumeAction/);
  assert.deepEqual(verificationContractErrors(indexWith({...ciObservation, resumeAction: 'resume by querying run-pending'}), {candidate: candidateSha}), []);
});
