import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  validateBlueprintSet,
  validateBlueprintSetFromOptions
} from '../../plugins/lingmiao-ai-bridge/skills/dev-blueprint/scripts/validate-blueprint-set.mjs';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-blueprint-set-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const files = {
    brief: path.join(root, 'product-brief.md'),
    prd: path.join(root, 'prd.md'),
    featureMap: path.join(root, 'feature-map.md'),
    architecture: path.join(root, 'architecture.md'),
  };
  fs.writeFileSync(files.brief, '# Product brief\n\nEvidence-backed problem and bounded outcome.\n');
  fs.writeFileSync(files.prd, [
    '# PRD',
    '',
    '## UJ-1. Complete the primary flow',
    'A user enters, completes three beats, and reaches a useful resolution.',
    '',
    '## FR-1. Save the primary result',
    'Journey: UJ-1. The user can save the result and recover from a retry.',
    '',
    '## RULE-1. Owned writes',
    'The owning capability is the only writer.',
    '',
    '## SM-1. Completion rate',
    'Target and current value are recorded.',
    '',
    '## OQ-1. Rollout owner',
    'The owner and due point are still open.',
    '',
  ].join('\n'));
  fs.writeFileSync(files.featureMap, [
    '# Feature map',
    '',
    '## FEAT-1. Primary result',
    'Links: FR-1, UJ-1. Status: MVP. Acceptance: authenticated write boundary.',
    '',
  ].join('\n'));
  fs.writeFileSync(files.architecture, [
    '# Architecture',
    '',
    '## AD-1. Owned writes',
    '- Binds: result persistence',
    '- Prevents: competing writers',
    '- Rule: only the owning module mutates records',
    '- Status: [ADOPTED]',
    '',
  ].join('\n'));
  return { root, files };
}

test('blueprint set validator accepts linked artifacts and reports machine scope', t => {
  const f = fixture(t);
  const result = validateBlueprintSet(f);
  assert.equal(result.status, 'PASS', result.issues.join('\n'));
  assert.equal(result.validationScope, 'blueprint-set-mechanics');
  assert.equal(result.hostVerification, 'NOT_RUN');
  assert.deepEqual(result.ids, { UJ: 1, FR: 1, RULE: 1, SM: 1, OQ: 1, FEAT: 1, AD: 1 });
});

test('blueprint set validator detects duplicate IDs and missing cross-artifact links', t => {
  const f = fixture(t);
  fs.appendFileSync(f.files.brief, '\n## UJ-1. Duplicate journey\n');
  let result = validateBlueprintSet(f);
  assert.equal(result.status, 'FAIL');
  assert.ok(result.issues.some(item => item.code === 'DUPLICATE_ID'));

  fs.writeFileSync(f.files.prd, fs.readFileSync(f.files.prd, 'utf8').replace('Journey: UJ-1. ', ''));
  fs.writeFileSync(f.files.featureMap, fs.readFileSync(f.files.featureMap, 'utf8').replace('Links: FR-1, UJ-1.', 'Links: no linked requirement.'));
  result = validateBlueprintSet(f);
  assert.ok(result.issues.some(item => item.code === 'FR_UNLINKED'));
  assert.ok(result.issues.some(item => item.code === 'FEAT_UNLINKED'));
});

test('blueprint set validator checks prototype references when a baseline is supplied', t => {
  const f = fixture(t);
  fs.writeFileSync(f.files.featureMap, '## FEAT-1. Primary result\nLinks: FR-1, UJ-1, PAGE-HOME, STATE-MISSING. Status: MVP. Acceptance: prototype state coverage.\n');
  const baseline = path.join(f.root, 'prototype-baseline.json');
  fs.writeFileSync(baseline, JSON.stringify({
    pages: [{ id: 'PAGE-HOME' }],
    states: [{ id: 'STATE-EMPTY' }],
    events: [{ id: 'EVENT-LOAD' }],
  }));
  const result = validateBlueprintSet({ ...f, prototypeBaseline: baseline });
  assert.equal(result.status, 'FAIL');
  assert.ok(result.issues.some(item => item.code === 'UNKNOWN_PROTOTYPE_REFERENCE' && item.reference === 'STATE-MISSING'));

  fs.writeFileSync(f.files.featureMap, '## FEAT-1. Primary result\nLinks: FR-1, UJ-1, PAGE-HOME, STATE-EMPTY, EVENT-LOAD. Status: MVP. Acceptance: prototype state coverage.\n');
  const valid = validateBlueprintSet({ ...f, prototypeBaseline: baseline });
  assert.equal(valid.status, 'PASS', valid.issues.join('\n'));
});

test('blueprint set CLI is read-only and reports missing artifacts without leaking input', t => {
  const f = fixture(t);
  const script = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/skills/dev-blueprint/scripts/validate-blueprint-set.mjs');
  const before = fs.readFileSync(f.files.prd, 'utf8');
  const ok = spawnSync(process.execPath, [script, '--root', f.root, '--json'], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.equal(fs.readFileSync(f.files.prd, 'utf8'), before);
  fs.unlinkSync(f.files.architecture);
  const missing = spawnSync(process.execPath, [script, '--root', f.root, '--json'], { encoding: 'utf8' });
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /MISSING_FILE/);
  assert.doesNotMatch(missing.stdout, /primary flow/);
});

test('blueprint set options support explicit split artifact paths', t => {
  const f = fixture(t);
  const result = validateBlueprintSetFromOptions({
    brief: f.files.brief,
    prd: f.files.prd,
    featureMap: f.files.featureMap,
    architecture: f.files.architecture,
  });
  assert.equal(result.status, 'PASS');
});

test('blueprint set rejects a single undeclared reference and wrong declaration owner', t => {
  const f = fixture(t);
  fs.writeFileSync(f.files.prd, fs.readFileSync(f.files.prd, 'utf8') + '\nReference RULE-99 once.\n');
  fs.writeFileSync(f.files.brief, '## FEAT-99. Misplaced\n');
  const result = validateBlueprintSet(f);
  assert.ok(result.issues.some(item => item.code === 'UNKNOWN_REFERENCE' && item.reference === 'RULE-99'));
  assert.ok(result.issues.some(item => item.code === 'ID_WRONG_ARTIFACT' && item.id === 'FEAT-99'));
});

test('blueprint set protects stable IDs against silent removal when comparing a previous root', t => {
  const f = fixture(t);
  const previous = path.join(f.root, 'previous');
  fs.mkdirSync(previous);
  for (const [key, file] of Object.entries(f.files)) {
    if (key === 'prototype') continue;
    fs.copyFileSync(file, path.join(previous, path.basename(file)));
  }
  fs.writeFileSync(f.files.prd, fs.readFileSync(f.files.prd, 'utf8').replace('## UJ-1.', '## UJ-2.'));
  const result = validateBlueprintSet({
    files: f.files,
    previousFiles: {
      brief: path.join(previous, 'product-brief.md'),
      prd: path.join(previous, 'prd.md'),
      featureMap: path.join(previous, 'feature-map.md'),
      architecture: path.join(previous, 'architecture.md'),
    },
  });
  assert.ok(result.issues.some(item => item.code === 'STABLE_ID_REMOVED' && item.id === 'UJ-1'));
  fs.writeFileSync(f.files.prd, fs.readFileSync(f.files.prd, 'utf8') + '\n[RETIRED] UJ-1\n');
  const valid = validateBlueprintSet({
    files: f.files,
    previousFiles: {
      brief: path.join(previous, 'product-brief.md'),
      prd: path.join(previous, 'prd.md'),
      featureMap: path.join(previous, 'feature-map.md'),
      architecture: path.join(previous, 'architecture.md'),
    },
  });
  assert.equal(valid.issues.some(item => item.code === 'STABLE_ID_REMOVED' && item.id === 'UJ-1'), false);
});


test('blueprint set validator binds manifest artifact paths and prototype baseline', t => {
  const f = fixture(t);
  const contract = path.join(f.root, 'blueprint-set.json');
  const manifest = {
    contractVersion: 'blueprint-set/v1',
    blueprintRef: 'BLUEPRINT-demo',
    sourceCommit: 'b2fb8b4ccc4c98fec8b1896196071c21dc77cb2b',
    artifacts: { brief: 'product-brief.md', prd: 'prd.md', featureMap: 'feature-map.md', architecture: 'architecture.md' },
    prototype: { status: 'not-provided', reason: '[ASSUMPTION] no prototype for this set' },
    status: 'READY',
    handoff: { next: 'dev-mvp', status: 'ready-for-foundation' },
  };
  fs.writeFileSync(contract, JSON.stringify(manifest, null, 2));
  let result = validateBlueprintSet({ ...f, contractFile: contract });
  assert.equal(result.status, 'PASS', JSON.stringify(result));

  manifest.artifacts.prd = 'other-prd.md';
  fs.writeFileSync(contract, JSON.stringify(manifest, null, 2));
  result = validateBlueprintSet({ ...f, contractFile: contract });
  assert.ok(result.issues.some(item => item.code === 'BLUEPRINT_ARTIFACT_MISMATCH' && item.artifact === 'prd'));

  const baseline = path.join(f.root, 'prototype-baseline.json');
  fs.writeFileSync(baseline, JSON.stringify({ pages: [{ id: 'PAGE-HOME' }], states: [], events: [] }));
  manifest.artifacts.prd = 'prd.md';
  manifest.prototype = {
    status: 'present',
    prototypeVersion: 'prototype-v1',
    baselineRef: 'prototype-baseline.json',
    targetProfiles: ['pc', 'mobile-web', 'wechat-mini-program', 'dingtalk-mini-program'],
    overlayCatalog: ['OVERLAY-SAVE-TOAST'],
  };
  fs.writeFileSync(contract, JSON.stringify(manifest, null, 2));
  result = validateBlueprintSet({ ...f, contractFile: contract, prototypeBaseline: baseline });
  assert.equal(result.status, 'PASS', JSON.stringify(result));

  manifest.prototype.baselineRef = 'wrong-baseline.json';
  fs.writeFileSync(contract, JSON.stringify(manifest, null, 2));
  result = validateBlueprintSet({ ...f, contractFile: contract, prototypeBaseline: baseline });
  assert.ok(result.issues.some(item => item.code === 'BLUEPRINT_PROTOTYPE_MISMATCH'));

  manifest.prototype.status = 'not-provided';
  manifest.prototype = { status: 'not-provided', reason: '[ASSUMPTION] no prototype for this set' };
  fs.writeFileSync(contract, JSON.stringify(manifest, null, 2));
  result = validateBlueprintSet({ ...f, contractFile: contract, prototypeBaseline: baseline });
  assert.ok(result.issues.some(item => item.code === 'BLUEPRINT_PROTOTYPE_MISMATCH'));
});

test('blueprint set update gate reports an incomplete previous baseline', t => {
  const f = fixture(t);
  const result = validateBlueprintSet({
    files: f.files,
    previousFiles: {
      brief: path.join(f.root, 'previous', 'product-brief.md'),
      prd: path.join(f.root, 'previous', 'prd.md'),
      featureMap: path.join(f.root, 'previous', 'feature-map.md'),
      architecture: path.join(f.root, 'previous', 'architecture.md'),
    },
  });
  assert.equal(result.status, 'FAIL');
  assert.ok(result.issues.some(item => item.code === 'INVALID_PREVIOUS_BLUEPRINT'));
});
