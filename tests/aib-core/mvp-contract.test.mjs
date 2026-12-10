import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  extractMvpContract,
  validateMvpContract,
  validateMvpContractFile,
} from '../../plugins/lingmiao-ai-bridge/skills/dev-mvp/scripts/validate-mvp-contract.mjs';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-mvp-contract-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const files = {
    input: path.join(root, 'mvp-base.md'),
    blueprint: path.join(root, 'architecture.md'),
    prototype: path.join(root, 'prototype-baseline.json'),
  };
  fs.writeFileSync(files.input, [
    '---',
    'mvpRef: "MVP-1"',
    'title: "First authenticated workspace loop"',
    'contractVersion: "dev-mvp/v1"',
    'blueprintRefs:',
    '  - "docs/architecture/example/architecture.md"',
    'prototypeRef: "prototype-v1"',
    'runtime: "Node.js modular monolith"',
    'moduleBoundaries:',
    '  - "MOD-1: Workspace module owns the first loop"',
    'persistence:',
    '  - "DATA-1: PostgreSQL repository and repeatable migration"',
    'auth:',
    '  - "AUTH-1: Verify the issuer and resolve the subject"',
    'tenantIsolation:',
    '  - "TENANT-1: Apply trusted tenant context to every query"',
    'api:',
    '  - "API-1: Versioned /api/v1 request and error envelope"',
    'health:',
    '  - "HEALTH-1: /health/live proves liveness and /health/ready checks readiness"',
    'firstLoop:',
    '  - "SLICE-1: Authenticated request resolves tenant context, validates, writes and reads a record, then returns a documented response"',
    'deferred:',
    '  - "DEFER-1: Broker remains deferred until measured evidence shows a second client channel"',
    'verification:',
    '  - "GATE-1: Run migration, unit, integration and HTTP smoke commands"',
    '---',
    '',
    'The plan records the selected architecture and its explicit deferred evidence. The baseline includes PAGE-HOME.',
    '',
  ].join('\n'));
  fs.writeFileSync(files.blueprint, '# Architecture\n\n## AD-1. Modular monolith\n');
  fs.writeFileSync(files.prototype, JSON.stringify({ pages: [{ id: 'PAGE-HOME' }] }));
  return { root, files };
}

test('MVP contract validates the foundation shape and reports its mechanical scope', t => {
  const f = fixture(t);
  const result = validateMvpContractFile(f.files.input, {
    blueprintFile: f.files.blueprint,
    prototypeBaseline: f.files.prototype,
  });
  assert.equal(result.status, 'PASS', JSON.stringify(result));
  assert.equal(result.validationScope, 'mvp-contract-mechanics');
  assert.equal(result.hostVerification, 'NOT_RUN');
  assert.equal(result.mvpRef, 'MVP-1');
  assert.deepEqual(result.files, {
    input: f.files.input,
    blueprint: f.files.blueprint,
    prototypeBaseline: f.files.prototype,
  });
});

test('MVP contract rejects missing foundation categories, duplicate IDs and weak loop evidence', t => {
  const f = fixture(t);
  let value = extractMvpContract(fs.readFileSync(f.files.input, 'utf8'));
  value.health = ['HEALTH-1: only a process check'];
  value.firstLoop = ['SLICE-1: return a placeholder response'];
  value.deferred = ['DEFER-1: maybe later'];
  value.firstLoop.push('STATE-MISSING');
  value.api = ['API-1: contract', 'API-1: duplicate'];
  const result = validateMvpContract(value);
  assert.equal(result.status, 'FAIL');
  assert.ok(result.errors.some(item => item.includes('readiness')));
  assert.ok(result.errors.some(item => item.includes('tenant context')));
  assert.ok(result.errors.some(item => item.includes('duplicate MVP contract ID')));
  assert.ok(result.errors.some(item => item.includes('activation evidence')));
  fs.appendFileSync(f.files.input, '\nSTATE-MISSING\n');
  const fileResult = validateMvpContractFile(f.files.input, { prototypeBaseline: f.files.prototype });
  assert.ok(fileResult.issues.some(item => item.code === 'UNKNOWN_PROTOTYPE_REFERENCE'));
});

test('MVP contract rejects unsupported versions, empty blueprint references and invented fields', t => {
  const f = fixture(t);
  const value = extractMvpContract(fs.readFileSync(f.files.input, 'utf8'));
  value.contractVersion = 'mvp/v2';
  value.blueprintRefs = [];
  value.unexpected = 'should fail';
  const result = validateMvpContract(value);
  assert.equal(result.status, 'FAIL');
  assert.ok(result.errors.some(item => item.includes('contractVersion')));
  assert.ok(result.errors.some(item => item.includes('blueprintRefs')));
  assert.ok(result.errors.some(item => item.includes('unknown MVP field')));
});

test('MVP contract CLI is read-only and does not echo source content', t => {
  const f = fixture(t);
  const script = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/skills/dev-mvp/scripts/validate-mvp-contract.mjs');
  const before = fs.readFileSync(f.files.input, 'utf8');
  const ok = spawnSync(process.execPath, [
    script, '--input', f.files.input, '--blueprint', f.files.blueprint,
    '--prototype-baseline', f.files.prototype, '--json',
  ], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.equal(fs.readFileSync(f.files.input, 'utf8'), before);
  fs.unlinkSync(f.files.input);
  const missing = spawnSync(process.execPath, [script, '--input', f.files.input, '--json'], { encoding: 'utf8' });
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /input: ENOENT|invalid/);
  assert.doesNotMatch(missing.stdout, /First authenticated workspace loop/);
});

test('MVP contract accepts explicit JSON input and rejects duplicate CLI authorities', t => {
  const f = fixture(t);
  const value = extractMvpContract(fs.readFileSync(f.files.input, 'utf8'));
  const json = path.join(f.root, 'mvp.json');
  fs.writeFileSync(json, JSON.stringify(value));
  const result = validateMvpContractFile(json);
  assert.equal(result.status, 'PASS', JSON.stringify(result));
  const script = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/skills/dev-mvp/scripts/validate-mvp-contract.mjs');
  const conflict = spawnSync(process.execPath, [script, '--input', json, '--input=' + f.files.input], { encoding: 'utf8' });
  assert.notEqual(conflict.status, 0);
  assert.match(conflict.stdout, /INVALID_ARGUMENTS/);
});
