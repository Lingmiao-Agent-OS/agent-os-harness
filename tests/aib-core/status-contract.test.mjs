import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalStatusDigest, normalizeDoctorReport, statusErrors, validateStatus } from '../../plugins/lingmiao-ai-bridge/contracts/status/validate-status.mjs';

const candidate = 'a'.repeat(40);
const now = new Date('2026-11-27T12:00:00Z');

function report() {
  return {
    generatedAt: '2026-11-27T11:00:00Z',
    projectRoot: '/workspace/project',
    host: 'claude',
    manifest: { version: '3.0.4' },
    checks: [
      { name: 'core-hook-events', status: 'PASS', detail: 'six events are registered' },
      { name: 'runtime-gitignore', status: 'NOT_RUN', detail: 'read-only fixture' }
    ],
    components: {
      'context-mode': { status: 'NOT_READY', reason: 'MCP was not probed' },
      'cnb-cli': { status: 'READY', reason: 'version check passed' }
    },
    evidenceIds: ['evidence-1'],
    acceptanceRefs: ['host-status']
  };
}

test('normalizes a Doctor report into a read-only status projection', () => {
  const value = normalizeDoctorReport(report(), { candidate, now });
  assert.equal(value.contract, 'aib/status/v1');
  assert.equal(value.readOnly, true);
  assert.equal(value.sourceRevision, candidate);
  assert.equal(value.candidate.sha, candidate);
  assert.equal(value.host.id, 'claude');
  assert.equal(value.verificationStatus, 'BLOCKED');
  assert.equal(value.capabilities.find(item => item.id === 'cnb-cli').status, 'available');
  assert.deepEqual(value.evidenceIds, ['evidence-1']);
  assert.equal(statusErrors(value, { candidate, now }).length, 0);
  assert.equal(value.digests.contractDigest, canonicalStatusDigest(value));
});

test('canonical status digest is independent of object key order', () => {
  const first = normalizeDoctorReport(report(), { candidate, now });
  const second = {};
  for (const key of Object.keys(first).reverse()) second[key] = first[key];
  second.digests.contractDigest = canonicalStatusDigest(second);
  assert.equal(canonicalStatusDigest(first), canonicalStatusDigest(second));
});

test('rejects a stale candidate and tampered contract digest', () => {
  const value = normalizeDoctorReport(report(), { candidate, now });
  value.sourceRevision = 'b'.repeat(40);
  assert.ok(statusErrors(value, { candidate, now }).some(error => /stale|sourceRevision/.test(error)));
  value.sourceRevision = candidate;
  value.digests.contractDigest = '0'.repeat(64);
  assert.ok(statusErrors(value, { candidate, now }).some(error => /contractDigest/.test(error)));
});

test('rejects future observations and writable status records', () => {
  const value = normalizeDoctorReport(report(), { candidate, now });
  value.observedAt = '2026-11-27T13:00:00Z';
  value.digests.contractDigest = canonicalStatusDigest(value);
  assert.ok(statusErrors(value, { candidate, now }).some(error => /future/.test(error)));
  value.observedAt = '2026-11-27T11:00:00Z';
  value.readOnly = false;
  value.digests.contractDigest = canonicalStatusDigest(value);
  const result = validateStatus(value, { candidate, now });
  assert.equal(result.status, 'BLOCKED');
});
