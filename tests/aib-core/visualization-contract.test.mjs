import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { validateVisualizationArtifact } from '../../plugins/lingmiao-ai-bridge/contracts/visualization/validate-visualization.mjs';

const base = {
  schema: 'aib.visualization/v1',
  id: 'va_debug_001',
  revision: 1,
  purpose: 'debug',
  kind: 'causal',
  format: 'mermaid',
  source: 'flowchart TD\n  A[Symptom] --> B[Evidence]\n  B -.-> C[Hypothesis]',
  title: 'Current diagnosis',
  summary: 'Show the current symptom, evidence and hypothesis chain.',
  facts: [{ id: 'f_1', text: 'The command failed', evidenceRefs: ['ev_1'] }],
  hypotheses: [{ id: 'h_1', text: 'The budget branch returns early', status: 'open', evidenceRefs: [] }],
  assumptions: [],
  claims: [{ text: 'The next action is a minimal probe', confidence: 'medium', kind: 'proposal' }],
  related: { projectId: 'p1', worktree: 'wt1', runId: 'r1', sourceSha: null, candidateId: null, candidateSha: null },
  evidenceRefs: ['ev_1'],
  contextHash: 'sha256:' + 'a'.repeat(64),
  status: 'draft',
  createdAt: '2026-12-03T00:00:00Z',
  updatedAt: '2026-12-03T00:00:00Z'
};

test('accepts a safe Mermaid explanation artifact', () => {
  assert.equal(validateVisualizationArtifact(base).status, 'PASS');
});

test('requires evidence for facts and rejects duplicate IDs', () => {
  const missingEvidence = structuredClone(base);
  missingEvidence.facts[0].evidenceRefs = [];
  assert.equal(validateVisualizationArtifact(missingEvidence).status, 'BLOCKED');
  const duplicate = structuredClone(base);
  duplicate.facts.push({ id: 'f_1', text: 'Same ID', evidenceRefs: ['ev_2'] });
  assert.equal(validateVisualizationArtifact(duplicate).status, 'BLOCKED');
});

test('rejects unsafe Mermaid and SVG source', () => {
  for (const source of ['flowchart TD\n  A --> B\n  click A \\"javascript:alert(1)\\"', 'flowchart TD\n  A[<b>unsafe</b>] --> B']) {
    const value = { ...base, source };
    assert.equal(validateVisualizationArtifact(value).status, 'BLOCKED');
  }
  const svg = { ...base, format: 'svg', kind: 'wireframe', source: '<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>' };
  assert.equal(validateVisualizationArtifact(svg).status, 'BLOCKED');
});

test('CLI is read-only and does not expose malformed input', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-visualization-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const input = path.join(dir, 'artifact.json');
  fs.writeFileSync(input, JSON.stringify(base, null, 2));
  const script = path.resolve('plugins/lingmiao-ai-bridge/contracts/visualization/validate-visualization.mjs');
  const good = spawnSync(process.execPath, [script, '--file', input], { encoding: 'utf8' });
  assert.equal(good.status, 0);
  assert.equal(fs.readFileSync(input, 'utf8'), JSON.stringify(base, null, 2));
  fs.writeFileSync(input, '{"secret":"token-value-that-must-not-appear"');
  const bad = spawnSync(process.execPath, [script, '--file', input], { encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.ok(!bad.stdout.includes('token-value-that-must-not-appear'));
});
