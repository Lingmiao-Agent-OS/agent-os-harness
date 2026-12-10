import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');

test('dev-verify carries bounded upstream QA phases and explicit resume rules', () => {
  const skill = fs.readFileSync(path.join(root, 'skills/dev-verify/SKILL.md'), 'utf8');
  for (const phase of ['preflight', 'setup', 'static', 'functional', 'browser', 'integration', 'ci', 'report', 'handoff']) {
    assert.match(skill, new RegExp(phase));
  }
  assert.match(skill, /bounded polling/);
  assert.match(skill, /never treated as PASS/);
  assert.match(skill, /Playwright/);
});

test('dev-ship carries candidate-bound delivery phases and PR retro sources', () => {
  const skill = fs.readFileSync(path.join(root, 'skills/dev-ship/SKILL.md'), 'utf8');
  for (const phase of ['preflight', 'candidate', 'review', 'documentation', 'target', 'wait', 'smoke', 'receipt', 'retrospective']) {
    assert.match(skill, new RegExp(phase));
  }
  assert.match(skill, /candidate SHA/);
  assert.match(skill, /bounded timeout/);
  assert.match(skill, /CHANGELOG/);
  const source = fs.readFileSync(path.join(root, 'skills/dev-ship/source-record.md'), 'utf8');
  assert.match(source, /GS-PR/);
  assert.match(source, /GS-RETRO/);
  assert.match(source, /GS-WAIT/);
});


test('dev-verify selects adaptive verification profiles and preserves candidate-bound handoff rules', () => {
  const skill = fs.readFileSync(path.join(root, 'skills/dev-verify/SKILL.md'), 'utf8');
  for (const heading of [
    'Derived Verification Matrix',
    'Baseline, candidate, and scope freeze',
    'Adaptive verification profiles',
    'CI observation protocol without a watcher',
    'Browser, host, and retry lifecycle',
    'Resume and handoff integrity',
    'Failure and return matrix',
  ]) assert.match(skill, new RegExp(heading));
  for (const profile of ['diff-aware', 'quick', 'targeted', 'full', 'regression']) assert.match(skill, new RegExp(profile));
  assert.match(skill, /omitted surface/);
  assert.match(skill, /same-surface prior baseline/);
  assert.match(skill, /two identical completed successful observations/);
  assert.match(skill, /If the head or base changes, discard the snapshot/);
  assert.match(skill, /superseded by a newer attempt/);
  assert.match(skill, /required acceptance/);
  assert.match(skill, /dev-review/);
  assert.match(skill, /worktree/);
});
