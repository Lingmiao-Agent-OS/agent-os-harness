import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { validateReviewRecord, validateSchema } from '../../plugins/lingmiao-ai-bridge/contracts/review/validate-review.mjs';

const plugin = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const text = fs.readFileSync(path.join(plugin, 'skills/dev-review/references/review-record-example.md'), 'utf8');
const example = JSON.parse(text.match(/```json\n([\s\S]*?)\n```/)[1]);
const candidate = '1'.repeat(40);
const make = () => structuredClone(example);
const now = new Date('2026-11-21T00:00:00Z');

test('the shipped Review Record example validates and authorizes its exact candidate', () => {
  assert.deepEqual(validateSchema(example), []);
  assert.equal(validateReviewRecord(example, { candidate, now }).status, 'PASS');
  const stale = validateReviewRecord(example, { candidate: '2'.repeat(40), now });
  assert.equal(stale.status, 'BLOCKED');
  assert.ok(stale.errors.some(error => /stale/.test(error)));
});

test('WAIVED requires explicit unexpired approval; it is not a test result', () => {
  const record = make(); record.result = 'WAIVED'; record.disposition = 'waived';
  assert.equal(validateReviewRecord(record, { candidate, now }).status, 'BLOCKED');
  record.waiver = { reason: 'Documented low-risk exception', scope: 'current commit', approvedBy: 'project-owner', approvedAt: '2026-11-20T00:00:00Z' };
  assert.equal(validateReviewRecord(record, { candidate, now }).status, 'PASS');
  record.waiver.expiresAt = '2026-11-20T12:00:00Z';
  assert.equal(validateReviewRecord(record, { candidate, now }).status, 'BLOCKED');
  delete record.waiver.expiresAt;
  record.waiver.approvedAt = '2026-11-22T00:00:00Z';
  assert.equal(validateReviewRecord(record, { candidate, now }).status, 'BLOCKED');
  const contract = JSON.parse(fs.readFileSync(path.join(plugin, 'config/aib-contracts.json')));
  assert.ok(contract.reviewStatuses.includes('WAIVED'));
  assert.equal(contract.statuses.includes('WAIVED'), false);
});

test('failed, incomplete and mislabeled reviews cannot ship', () => {
  for (const [result, disposition] of [['FAIL','fix-required'],['BLOCKED','blocked'],['NOT_RUN','not-run']]) {
    const record = make(); Object.assign(record, { result, disposition });
    assert.equal(validateReviewRecord(record, { candidate, now }).status, 'BLOCKED');
  }
  const record = make(); record.reviewedFiles = 0;
  assert.equal(validateReviewRecord(record, { candidate, now }).status, 'BLOCKED');
  const high = make(); high.findings = [{ id: 'F1', severity: 'high', classification: 'config-integrity', evidence: ['config.mjs:10'] }];
  assert.equal(validateReviewRecord(high, { candidate, now }).status, 'BLOCKED');
  const invalid = make(); delete invalid.provider;
  assert.equal(validateReviewRecord(invalid, { candidate, now }).status, 'BLOCKED');
});

test('incremental reviews must link the actual preceding candidate and record', () => {
  const previousRecord = make();
  const record = make();
  record.reviewId = 'REV-2026-0002'; record.sourceRevision = '2'.repeat(40);
  record.scope = { mode: 'range', base: candidate, head: record.sourceRevision };
  record.reviewRelation = { kind: 'incremental', previousReviewId: previousRecord.reviewId, baseReviewId: previousRecord.reviewId, changedSince: candidate };
  assert.equal(validateReviewRecord(record, { candidate: record.sourceRevision, previousRecord, now }).status, 'PASS');
  assert.equal(validateReviewRecord(record, { candidate: record.sourceRevision, now }).status, 'BLOCKED');
  const range = record.scope;
  record.scope = { mode: 'commit', commit: record.sourceRevision };
  assert.equal(validateReviewRecord(record, { candidate: record.sourceRevision, previousRecord, now }).status, 'BLOCKED', 'reviewing only the last commit could omit intervening commits');
  record.scope = range;
  record.reviewRelation.changedSince = '3'.repeat(40);
  assert.equal(validateReviewRecord(record, { candidate: record.sourceRevision, previousRecord, now }).status, 'BLOCKED');
  delete record.reviewRelation.previousReviewId;
  assert.notDeepEqual(validateSchema(record), []);
});

function incremental(previous, id, sha) {
  const record = make();
  record.reviewId = id; record.sourceRevision = sha;
  record.scope = { mode: 'range', base: previous.sourceRevision, head: sha };
  record.reviewRelation = { kind: 'incremental', previousReviewId: previous.reviewId, baseReviewId: previous.reviewRelation.baseReviewId || previous.reviewId, changedSince: previous.sourceRevision };
  return record;
}

test('incremental review cannot drop, hide or downgrade an unresolved finding', () => {
  const previousRecord = make();
  Object.assign(previousRecord, { result: 'FAIL', disposition: 'fix-required', next: 'dev-build', findings: [{ id: 'F1', severity: 'high', classification: 'config-integrity', evidence: ['config.mjs:10'] }] });
  const record = incremental(previousRecord, 'REV-fix', '2'.repeat(40));
  const check = () => validateReviewRecord(record, { candidate: record.sourceRevision, previousRecord, now });
  assert.equal(check().status, 'BLOCKED', 'omitting the old finding must not pass');
  record.reviewRelation.carriedForwardFindings = ['F1'];
  assert.equal(check().status, 'BLOCKED', 'a carried id cannot hide outside current findings');
  record.findings = [{ ...previousRecord.findings[0], severity: 'low' }];
  assert.equal(check().status, 'BLOCKED', 'carried severity cannot be silently downgraded');
  record.findings[0].severity = 'high';
  assert.equal(check().status, 'BLOCKED', 'unresolved high findings cannot pass');
  record.findings = []; record.reviewRelation.carriedForwardFindings = [];
  record.reviewRelation.resolvedFindings = [{ id: 'F1', reason: 'Atomic replacement preserves third-party configuration', evidence: ['tests/config.test.mjs: PASS'], verifiedAtRevision: record.sourceRevision }];
  assert.equal(check().status, 'PASS', 'a reviewed fix can legitimately pass after a failed review');
  record.reviewRelation.resolvedFindings[0].verifiedAtRevision = candidate;
  assert.equal(check().status, 'BLOCKED', 'resolution evidence must match this candidate');
});

test('incremental chains validate previous semantics and require all earlier records', () => {
  const initial = make();
  const second = incremental(initial, 'REV-second', '2'.repeat(40));
  const third = incremental(second, 'REV-third', '3'.repeat(40));
  assert.equal(validateReviewRecord(third, { candidate: third.sourceRevision, previousRecord: second, now }).status, 'BLOCKED');
  assert.equal(validateReviewRecord(third, { candidate: third.sourceRevision, previousRecords: [initial, second], now }).status, 'PASS');
  initial.reviewedFiles = 0;
  assert.equal(validateReviewRecord(second, { candidate: second.sourceRevision, previousRecord: initial, now }).status, 'BLOCKED');
  assert.equal(validateReviewRecord(third, { candidate: third.sourceRevision, previousRecords: [initial, second], now }).status, 'BLOCKED');
  initial.reviewableFiles = 0;
  assert.equal(validateReviewRecord(initial, { candidate, now }).status, 'BLOCKED', 'an empty candidate is not a completed review');
});

test('installed review CLI returns nonzero for missing or stale records', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-review-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const record = path.join(cwd, 'review.json'); fs.writeFileSync(record, JSON.stringify(example));
  const cli = path.join(plugin, 'contracts/review/validate-review.mjs');
  const invoke = sha => spawnSync(process.execPath, [cli, '--record', record, '--candidate', sha], { cwd, encoding: 'utf8' });
  assert.equal(invoke(candidate).status, 0);
  assert.equal(JSON.parse(invoke('2'.repeat(40)).stdout).status, 'BLOCKED');
  assert.equal(invoke('2'.repeat(40)).status, 1);
  fs.unlinkSync(record);
  assert.equal(invoke(candidate).status, 1);
});
