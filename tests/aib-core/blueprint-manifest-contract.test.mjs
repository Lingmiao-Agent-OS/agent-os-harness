import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { validateBlueprintContract, validateBlueprintContractFile } from '../../plugins/lingmiao-ai-bridge/skills/dev-blueprint/scripts/validate-blueprint-contract.mjs';

const profiles = ['pc', 'mobile-web', 'wechat-mini-program', 'dingtalk-mini-program'];
const valid = () => ({
  contractVersion: 'blueprint-set/v1',
  blueprintRef: 'BLUEPRINT-demo',
  sourceCommit: 'b2fb8b4ccc4c98fec8b1896196071c21dc77cb2b',
  artifacts: { brief: 'docs/product/demo/product-brief.md', prd: 'docs/product/demo/prd.md', featureMap: 'docs/product/demo/feature-map.md', architecture: 'docs/architecture/demo/architecture.md' },
  prototype: { status: 'present', prototypeVersion: 'prototype-v1', baselineRef: 'docs/prototypes/demo/prototype-baseline.json', targetProfiles: profiles, overlayCatalog: ['OVERLAY-ORDER-CONFIRM', 'OVERLAY-SAVE-TOAST'] },
  status: 'READY',
  handoff: { next: 'dev-mvp', status: 'ready-for-foundation' },
});

test('blueprint manifest validates platform profile handoff', () => {
  const result = validateBlueprintContract(valid());
  assert.equal(result.status, 'PASS', JSON.stringify(result));
  assert.equal(result.validationScope, 'blueprint-contract-mechanics');
  assert.equal(result.hostVerification, 'NOT_RUN');
  assert.equal(result.blueprintRef, 'BLUEPRINT-demo');
});

test('blueprint manifest rejects incomplete prototype handoff and unsafe paths', () => {
  const value = valid(); value.prototype.targetProfiles = ['pc']; value.artifacts.prd = '../secret.md';
  const result = validateBlueprintContract(value);
  assert.equal(result.status, 'FAIL');
  assert.ok(result.issues.some(item => item.code === 'INCOMPLETE_TARGET_PROFILES'));
  assert.ok(result.issues.some(item => item.code === 'INVALID_ARTIFACT_PATH'));
});

test('blueprint manifest supports an explicit prototype-less reason', () => {
  const value = valid(); value.prototype = { status: 'not-provided', reason: '[ASSUMPTION] No approved prototype exists yet.' };
  assert.equal(validateBlueprintContract(value).status, 'PASS');
});

test('blueprint manifest CLI is bounded, read-only and does not echo source content', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-blueprint-manifest-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'blueprint-set.json'); const body = JSON.stringify(valid(), null, 2); fs.writeFileSync(file, body);
  const script = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/skills/dev-blueprint/scripts/validate-blueprint-contract.mjs');
  const run = spawnSync(process.execPath, [script, '--input', file, '--json'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr); assert.equal(fs.readFileSync(file, 'utf8'), body);
  fs.writeFileSync(file, '{"contractVersion":"blueprint-set/v1","sourceCommit":"ghp_' + 's'.repeat(38) + '"}');
  const bad = spawnSync(process.execPath, [script, '--input', file, '--json'], { encoding: 'utf8' });
  assert.equal(bad.status, 1); assert.doesNotMatch(bad.stdout, /ghp_/);
});

test('blueprint manifest matches schema constraints for nested fields and unique platform metadata', () => {
  const value = valid();
  value.prototype.extra = 'unexpected';
  value.prototype.targetProfiles = ['pc', 'mobile-web', 'wechat-mini-program', 'dingtalk-mini-program', 'ios'];
  value.prototype.overlayCatalog = ['OVERLAY-SAVE-TOAST', 'OVERLAY-SAVE-TOAST'];
  const result = validateBlueprintContract(value);
  assert.equal(result.status, 'FAIL');
  assert.ok(result.issues.some(item => item.code === 'UNKNOWN_PROTOTYPE_FIELD'));
  assert.ok(result.issues.some(item => item.code === 'UNKNOWN_TARGET_PROFILE'));
  assert.ok(result.issues.some(item => item.code === 'DUPLICATE_OVERLAY_ID'));
});

test('blueprint manifest CLI emits a real newline and explains invalid arguments', () => {
  const script = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/skills/dev-blueprint/scripts/validate-blueprint-contract.mjs');
  const invalid = spawnSync(process.execPath, [script, '--not-a-real-option'], { encoding: 'utf8' });
  assert.equal(invalid.status, 1);
  assert.ok(invalid.stdout.endsWith('}\n'));
  assert.equal(invalid.stdout.endsWith('}\\n'), false);
  const report = JSON.parse(invalid.stdout);
  assert.ok(report.issues.every(item => typeof item.message === 'string' && item.message.length > 0));
});
