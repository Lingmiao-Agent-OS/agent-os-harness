import test from 'node:test';
import assert from 'node:assert/strict';
import { validateComponentLifecycle } from '../../plugins/lingmiao-ai-bridge/contracts/component/validate-component-lifecycle.mjs';

const digest = 'a'.repeat(64);
const base = () => ({
  contract: 'aib/component-lifecycle/v1',
  operationId: 'op-1',
  componentId: 'context-mode',
  owner: 'harness',
  scope: { kind: 'plugin', host: 'none' },
  operation: 'upgrade',
  operationStatus: 'SUCCEEDED',
  verificationStatus: 'PASS',
  observedAt: '2026-11-27T00:00:00Z',
  source: { kind: 'bundled', ref: 'aib-v3.0.4', revision: 'de6cdb0f1690e93fef7cd2575720ef5cd0a7a25c', artifactDigest: digest },
  candidate: { id: 'context-mode@1.0.169', version: '1.0.169', channel: 'stable', artifactDigest: digest },
  before: { version: '1.0.168', artifactDigest: digest, loaded: true },
  after: { version: '1.0.169', artifactDigest: digest, loaded: true },
  rollback: { supported: true, attempted: false, verificationStatus: 'NOT_RUN' },
  concurrency: { idempotencyKey: 'context-mode-upgrade-op-1', lock: 'acquired' },
  evidenceIds: ['ev-1'],
  restartRequired: false,
  oldSessionBlocked: false
});

test('accepts a verified Harness component upgrade receipt', () => {
  assert.deepEqual(validateComponentLifecycle(base()), { status: 'PASS', valid: true, errors: [] });
});

test('requires a reason for unsupported lifecycle adapters', () => {
  const receipt = base();
  receipt.operationStatus = 'NOT_RUN';
  receipt.verificationStatus = 'NOT_RUN';
  assert.equal(validateComponentLifecycle(receipt).status, 'FAIL');
  receipt.unsupportedReason = 'No verified lifecycle adapter';
  assert.equal(validateComponentLifecycle(receipt).status, 'PASS');
});

test('blocks false success and unsafe preview activation', () => {
  const receipt = base();
  receipt.operationStatus = 'SUCCEEDED';
  receipt.verificationStatus = 'FAIL';
  assert.equal(validateComponentLifecycle(receipt).status, 'FAIL');
  const preview = base();
  preview.candidate.channel = 'preview';
  delete preview.candidate.signature;
  assert.equal(validateComponentLifecycle(preview).status, 'FAIL');
  preview.candidate.signature = 'sig:example';
  assert.equal(validateComponentLifecycle(preview).status, 'PASS');
});

test('requires rollback evidence and restart blocking for old sessions', () => {
  const receipt = base();
  receipt.operation = 'rollback';
  receipt.operationStatus = 'SUCCEEDED';
  receipt.verificationStatus = 'PASS';
  receipt.rollback.attempted = false;
  assert.equal(validateComponentLifecycle(receipt).status, 'FAIL');
  receipt.rollback.attempted = true;
  receipt.rollback.reference = 'op-restore-1';
  receipt.oldSessionBlocked = true;
  receipt.restartRequired = false;
  assert.equal(validateComponentLifecycle(receipt).status, 'FAIL');
  receipt.restartRequired = true;
  assert.equal(validateComponentLifecycle(receipt).status, 'FAIL');
  receipt.rollback.verificationStatus = 'PASS';
  receipt.evidenceIds.push('ev-rollback');
  assert.equal(validateComponentLifecycle(receipt).status, 'PASS');
});

test('requires a known channel and evidence for successful activation', () => {
  const unknown = base();
  unknown.candidate.channel = 'unknown';
  assert.equal(validateComponentLifecycle(unknown).status, 'FAIL');
  const withoutEvidence = base();
  withoutEvidence.evidenceIds = [];
  assert.equal(validateComponentLifecycle(withoutEvidence).status, 'FAIL');
});

test('requires source and candidate artifact digests to agree', () => {
  const receipt = base();
  receipt.source.artifactDigest = 'b'.repeat(64);
  assert.equal(validateComponentLifecycle(receipt).status, 'FAIL');
});

test('rejects future timestamps', () => {
  const receipt = base();
  receipt.observedAt = '2999-01-01T00:00:00Z';
  assert.equal(validateComponentLifecycle(receipt).status, 'FAIL');
});
