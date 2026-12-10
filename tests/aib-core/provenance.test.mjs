import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const repo = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const registry = JSON.parse(fs.readFileSync(path.join(repo, 'config/upstream-capabilities.json'), 'utf8'));
const targetRevision = registry.audit.baseRevision;
const skillNames = [
  'dev-discover',
  'dev-prototype',
  'dev-blueprint',
  'dev-refine',
  'dev-spec',
  'dev-tasks',
  'dev-build',
  'dev-verify',
  'dev-review',
  'dev-ship',
  'dev-doc',
  'dev-mvp',
  'dev-debug',
];

test('every native dev Skill source record identifies the reconciled AIB target', () => {
  for (const name of skillNames) {
    const file = path.join(repo, 'skills', name, 'source-record.md');
    const content = fs.readFileSync(file, 'utf8');
    assert.match(content, /## Provenance status/);
    assert.match(content, new RegExp('AIB target revision:\\*\\*.*' + targetRevision));
    assert.match(content, /Last reconciled.*2026-11-22/);
    assert.doesNotMatch(content, /The latest main route was read at commit/);
    assert.doesNotMatch(content, /AIB target ref:.*main commit/);
  }
});

test('dev-ship provenance records the required PR and retrospective sources', () => {
  const file = path.join(repo, 'skills', 'dev-ship', 'source-record.md');
  const content = fs.readFileSync(file, 'utf8');
  assert.match(content, /docs\/writing-prs\.md/);
  assert.match(content, /retro\/SKILL\.md/);
});
