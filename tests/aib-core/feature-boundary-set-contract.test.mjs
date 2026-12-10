import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  validateFeatureBoundarySet,
  validateFeatureBoundarySetFromOptions,
} from '../../plugins/lingmiao-ai-bridge/contracts/feature/validate-feature-set.mjs';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-feature-set-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const files = {
    boundary: path.join(root, 'feature-boundary.md'),
    docsImpact: path.join(root, 'docs-impact.md'),
    featureMap: path.join(root, 'feature-map.md'),
    prototype: path.join(root, 'prototype-baseline.json'),
  };
  fs.writeFileSync(files.boundary, [
    '---',
    'featureRef: "FEAT-42"',
    'title: "Submit a draft"',
    'behavior:',
    '  - "BHV-1: Submit the current draft"',
    'rules:',
    '  - "RULE-1: A revision is idempotent"',
    'states:',
    '  - "ST-1: Draft becomes submitted"',
    'permissions:',
    '  - "PERM-1: Workspace member may submit"',
    'exceptions:',
    '  - "EX-1: Stale revision is rejected"',
    'acceptance:',
    '  - "AC-1: Submission succeeds once"',
    '  - "AC-2: Other workspace is denied"',
    'docsImpact: "api"',
    'contractVersion: "dev-refine/v1"',
    '---',
    '',
    '## Intent and actors',
    'A workspace member submits a draft.',
    '',
    '## Behavior',
    'The flow starts at PAGE-HOME, uses STATE-DRAFT, and emits EVENT-SUBMIT.',
    '',
  ].join('\n'));
  fs.writeFileSync(files.docsImpact, [
    '---',
    'featureRef: "FEAT-42"',
    'contractVersion: "dev-refine/v1"',
    'docsImpact: "api"',
    'owner: "API owner"',
    'affectedPaths:',
    '  - "docs/api.md"',
    'verification: "Run the API contract test and inspect the generated diff."',
    '---',
    '',
    '## Reason',
    'The submission endpoint is a durable external contract.',
    '',
  ].join('\n'));
  fs.writeFileSync(files.featureMap, '# Feature map\n\n## FEAT-42. Submit a draft\nLinks: the PRD and the approved boundary.\n');
  fs.writeFileSync(files.prototype, JSON.stringify({
    pages: [{ id: 'PAGE-HOME' }],
    states: [{ id: 'STATE-DRAFT' }],
    events: [{ id: 'EVENT-SUBMIT' }],
  }));
  return { root, files };
}

test('feature boundary set validator accepts linked artifacts and reports machine scope', t => {
  const f = fixture(t);
  const result = validateFeatureBoundarySet({ files: f.files, prototypeBaseline: f.files.prototype });
  assert.equal(result.status, 'PASS', JSON.stringify(result.issues));
  assert.equal(result.validationScope, 'feature-boundary-set-mechanics');
  assert.equal(result.hostVerification, 'NOT_RUN');
  assert.equal(result.featureRef, 'FEAT-42');
  assert.equal(result.docsImpact, 'api');
});

test('feature boundary set validator detects drift across impact, map and prototype', t => {
  const f = fixture(t);
  fs.writeFileSync(f.files.docsImpact, fs.readFileSync(f.files.docsImpact, 'utf8').replace('docsImpact: "api"', 'docsImpact: "ops"'));
  fs.writeFileSync(f.files.featureMap, '# Feature map\n\n## FEAT-99. Different feature\n');
  fs.appendFileSync(f.files.boundary, '\nThe fallback is STATE-MISSING.\n');
  const result = validateFeatureBoundarySet({ files: f.files, prototypeBaseline: f.files.prototype });
  assert.equal(result.status, 'FAIL');
  assert.ok(result.issues.some(item => item.code === 'DOCS_IMPACT_MISMATCH'));
  assert.ok(result.issues.some(item => item.code === 'FEATURE_UNLINKED'));
  assert.ok(result.issues.some(item => item.code === 'UNKNOWN_PROTOTYPE_REFERENCE'));
});

test('feature boundary set validator requires the documented none rationale', t => {
  const f = fixture(t);
  fs.writeFileSync(f.files.boundary, fs.readFileSync(f.files.boundary, 'utf8').replace('docsImpact: "api"', 'docsImpact: "none"'));
  fs.writeFileSync(f.files.docsImpact, [
    '---',
    'featureRef: "FEAT-42"',
    'contractVersion: "dev-refine/v1"',
    'docsImpact: "none"',
    'owner: "Feature owner"',
    'verification: "Repeat the repository documentation search."',
    '---',
  ].join('\n'));
  const result = validateFeatureBoundarySet({ files: f.files });
  assert.equal(result.status, 'FAIL');
  assert.ok(result.issues.some(item => item.code === 'DOCS_IMPACT_REASON_REQUIRED'));
  fs.appendFileSync(f.files.docsImpact, '\n## Reason\nNo durable document needs an update after searching docs/ and the API index.\n');
  const valid = validateFeatureBoundarySet({ files: f.files });
  assert.equal(valid.status, 'PASS', JSON.stringify(valid.issues));
});

test('feature boundary set CLI is read-only and does not echo source content', t => {
  const f = fixture(t);
  const script = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/contracts/feature/validate-feature-set.mjs');
  const before = fs.readFileSync(f.files.boundary, 'utf8');
  const ok = spawnSync(process.execPath, [
    script, '--boundary', f.files.boundary, '--docs-impact', f.files.docsImpact,
    '--feature-map', f.files.featureMap, '--prototype-baseline', f.files.prototype, '--json',
  ], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.equal(fs.readFileSync(f.files.boundary, 'utf8'), before);
  fs.unlinkSync(f.files.docsImpact);
  const missing = spawnSync(process.execPath, [
    script, '--boundary', f.files.boundary, '--docs-impact', f.files.docsImpact, '--json',
  ], { encoding: 'utf8' });
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /MISSING_FILE/);
  assert.doesNotMatch(missing.stdout, /Submit the current draft/);
});

test('feature boundary set options support explicit split artifact paths', t => {
  const f = fixture(t);
  const result = validateFeatureBoundarySetFromOptions({
    boundary: f.files.boundary,
    docsImpact: f.files.docsImpact,
    featureMap: f.files.featureMap,
    prototype: f.files.prototype,
  });
  assert.equal(result.status, 'PASS', JSON.stringify(result.issues));
});
