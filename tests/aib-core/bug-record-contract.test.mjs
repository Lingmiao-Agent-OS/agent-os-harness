import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { extractBugRecord, validateBugRecord } from '../../plugins/lingmiao-ai-bridge/contracts/bug/validate-bug-record.mjs';

const cli = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/contracts/bug/validate-bug-record.mjs');
const evidence = (evidenceId, status) => ({ evidenceId, kind: 'test', commandOrUrl: 'node --test regression.test.mjs', status, sourceRevision: (status === 'PASS' ? '2' : '1').repeat(40), exitCode: status === 'PASS' ? 0 : 1, ...(status === 'PASS' ? {} : { reason: 'expected reproduction before repair' }), observedAt: '2026-11-22T00:00:00Z', artifacts: ['docs/acceptance/log.txt'] });
const record = () => ({ contractVersion: 'dev-debug/v1', statusAuthority: 'Plane / Agent-OS', sourceCommit: '1'.repeat(40), createdAt: '2026-11-22T00:00:00Z', status: 'PASS', bugRef: 'BUG-1', category: 'regression', severity: 'medium', symptom: 'a rejected request writes a row', environment: { runtime: 'Node 22', API_KEY: '<REDACTED>' }, reproductionEvidence: [evidence('EVID-red', 'FAIL')], minimalRepro: 'send one invalid request to an isolated fixture', hypotheses: ['validation occurs after commit'], probes: ['EVID-red'], rootCause: 'validation ran after persistence', fixCommit: '2'.repeat(40), regressionEvidence: [evidence('EVID-green', 'PASS')], remainingRisk: [] });
const markdown = value => `# Bug Record\n<!-- AIB_BUG_RECORD_START -->\n\`\`\`json\n${JSON.stringify(value)}\n\`\`\`\n<!-- AIB_BUG_RECORD_END -->\n`;

test('Bug contract accepts red-to-green repair evidence while keeping live verification unclaimed', () => {
  const result = validateBugRecord(record());
  assert.equal(result.status, 'PASS', result.errors.join('\n'));
  assert.equal(result.repairEvidenceComplete, true);
  assert.equal(result.liveVerificationStatus, 'NOT_RUN');
  assert.equal(result.validationScope, 'machine-contract');
});

test('Diagnosis-only and blocked records remain distinct from a verified repair', () => {
  const value = record();
  value.fixCommit = null;
  value.regressionEvidence = [];
  assert.equal(validateBugRecord(value).status, 'PASS');
  assert.equal(validateBugRecord(value).repairEvidenceComplete, false);
  value.rootCause = null;
  value.status = 'BLOCKED';
  value.reproductionEvidence = [{ ...evidence('EVID-unrun', 'NOT_RUN'), reason: 'fixture unavailable', artifacts: [] }];
  assert.equal(validateBugRecord(value).status, 'PASS');
  assert.equal(validateBugRecord(value).recordStatus, 'BLOCKED');
  for (const status of ['FAIL', 'SKIPPED', 'NOT_RUN', 'BLOCKED']) {
    const blockedRepair = { ...record(), status };
    const result = validateBugRecord(blockedRepair);
    assert.equal(result.status, 'PASS', 'a truthful non-PASS snapshot remains structurally valid');
    assert.equal(result.recordStatus, status);
    assert.equal(result.repairEvidenceComplete, false, 'passing regression evidence cannot erase the Bug snapshot blocker');
  }
});

test('Bug contract rejects guessed root causes, fake PASS and unverified regression gates', () => {
  const value = record();
  value.rootCause = null;
  assert.equal(validateBugRecord(value).status, 'BLOCKED');
  value.rootCause = 'confirmed cause';
  value.reproductionEvidence = [];
  assert.ok(validateBugRecord(value).errors.some(error => /observed reproduction/.test(error)));
  value.reproductionEvidence = [evidence('EVID-red', 'FAIL')];
  for (const status of ['FAIL', 'NOT_RUN', 'BLOCKED', 'SKIPPED']) {
    value.regressionEvidence = [{ ...evidence('EVID-green', status), reason: 'fixture condition' }];
    assert.ok(validateBugRecord(value).errors.some(error => /PASS repair/.test(error)), status);
  }
});

test('Bug root-cause claims require observed failed execution, not a placeholder FAIL label', () => {
  assert.equal(validateBugRecord(record()).status, 'PASS');
  for (const edit of [
    item => item.artifacts = [],
    item => { delete item.exitCode; delete item.observation; },
  ]) {
    const value = record(); edit(value.reproductionEvidence[0]);
    const result = validateBugRecord(value);
    assert.equal(result.status, 'BLOCKED');
    assert.equal(result.repairEvidenceComplete, false);
    assert.ok(result.errors.some(error => error.startsWith('reproductionEvidence[0]')));
  }
});

test('Bug evidence is bound to the diagnosed revision and the exact fix revision', () => {
  const value = record();
  value.regressionEvidence[0].sourceRevision = value.sourceCommit;
  assert.ok(validateBugRecord(value).errors.some(error => /stale/.test(error)));
  value.regressionEvidence[0].sourceRevision = value.fixCommit;
  value.reproductionEvidence[0].sourceRevision = '3'.repeat(40);
  assert.ok(validateBugRecord(value).errors.some(error => /stale/.test(error)));
});

test('Bug contract rejects malformed evidence, unsupported category and duplicate IDs', () => {
  const value = record();
  value.regressionEvidence = ['looks green'];
  assert.equal(validateBugRecord(value).status, 'BLOCKED');
  value.regressionEvidence = [{ ...evidence('EVID-red', 'PASS'), artifacts: [], observedAt: 'yesterday' }];
  const errors = validateBugRecord(value).errors;
  assert.ok(errors.some(error => /duplicate evidence/.test(error)));
  assert.ok(errors.some(error => /observedAt/.test(error)));
  value.regressionEvidence[0].observedAt = '2026-11-22T00:00:00Z';
  assert.ok(validateBugRecord(value).errors.some(error => /retained artifacts/.test(error)));
  value.category = 'invented';
  assert.ok(validateBugRecord(value).errors.some(error => /category/.test(error)));
  assert.equal(validateBugRecord(null).status, 'BLOCKED');
});

test('Bug contract blocks credential-bearing records without exposing the secret', () => {
  const value = record();
  value.environment.API_KEY = 'private-fixture-secret';
  let result = validateBugRecord(value);
  assert.equal(result.status, 'BLOCKED');
  assert.doesNotMatch(JSON.stringify(result), /private-fixture-secret/);
  value.environment.API_KEY = 'present';
  value.reproductionEvidence[0].commandOrUrl = 'curl -H "Authorization: Bearer secret-fixture-credential" example.invalid';
  result = validateBugRecord(value);
  assert.equal(result.status, 'BLOCKED');
  assert.doesNotMatch(JSON.stringify(result), /secret-fixture-credential/);
  value.reproductionEvidence[0].commandOrUrl = 'curl -H "Authorization: Bearer $TOKEN" example.invalid';
  assert.equal(validateBugRecord(value).status, 'PASS');
});

test('Bug projection rejects duplicate blocks and parses a single authority', () => {
  const value = record();
  assert.deepEqual(extractBugRecord(markdown(value)), value);
  assert.deepEqual(extractBugRecord(JSON.stringify(value)), value);
  assert.throws(() => extractBugRecord(markdown(value) + markdown(value)), /AMBIGUOUS/);
  assert.throws(() => extractBugRecord('invalid'), /MISSING/);
  assert.throws(() => extractBugRecord('{"token":"secret-fixture-credential", bad}'), /^Error: BUG_RECORD_JSON_INVALID$/);
});

test('Bug projection rejects duplicate status and identity fields, Unicode aliases and excessive nesting', () => {
  const value = record(), canonical = JSON.stringify(value);
  const invalid = [
    canonical.replace('"status":"PASS"', '"status":"BLOCKED","status":"PASS"'),
    canonical.replace('"bugRef":"BUG-1"', '"bugRef":"OTHER","bugRef":"BUG-1"'),
    canonical.replace('"status":"PASS"', '"st\\u0061tus":"BLOCKED","status":"PASS"'),
    '{"nested":' + '['.repeat(66) + '0' + ']'.repeat(66) + '}',
    '{"large":"' + 'x'.repeat(4 * 1024 * 1024) + '"}',
  ];
  for (const input of invalid) {
    assert.throws(() => extractBugRecord(input), /^Error: BUG_RECORD_JSON_INVALID$/);
    assert.throws(() => extractBugRecord(markdown(value).replace(canonical, input)), /^Error: BUG_RECORD_JSON_INVALID$/);
  }
  assert.deepEqual(extractBugRecord(canonical), value);
});

test('Installed Bug CLI is read-only and never echoes malformed secret-bearing JSON', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-bug-contract-'));
  try {
    const file = path.join(root, 'bug-record.md'), text = markdown(record());
    fs.writeFileSync(file, text);
    let run = spawnSync(process.execPath, [cli, '--file', file], { cwd: root, encoding: 'utf8' });
    assert.equal(run.status, 0, run.stdout + run.stderr);
    assert.equal(fs.readFileSync(file, 'utf8'), text);
    assert.deepEqual(fs.readdirSync(root), ['bug-record.md']);
    fs.writeFileSync(file, '{"token":"secret-fixture-credential", bad}');
    run = spawnSync(process.execPath, [cli, '--file', file], { cwd: root, encoding: 'utf8' });
    assert.equal(run.status, 1);
    assert.match(run.stdout, /BUG_RECORD_JSON_INVALID/);
    assert.doesNotMatch(run.stdout + run.stderr, /secret-fixture-credential/);
    fs.writeFileSync(file, '{"status":"secret-fixture-credential","status":"PASS"}');
    run = spawnSync(process.execPath, [cli, '--file', file], { cwd: root, encoding: 'utf8' });
    assert.equal(run.status, 1);
    assert.match(run.stdout, /BUG_RECORD_JSON_INVALID/);
    assert.doesNotMatch(run.stdout + run.stderr, /secret-fixture-credential/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
