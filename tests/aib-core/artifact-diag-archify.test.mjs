import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { renderArchitecture, validateArchitecture } from '../../plugins/lingmiao-ai-bridge/skills/artifact-diag/runtime/archify/architecture-renderer.mjs';

const fixture = {
  schema_version: 1,
  diagram_type: 'architecture',
  meta: { title: '注文処理アーキテクチャ', subtitle: 'Web requests flow through API, worker, and storage.', locale: 'ja' },
  layout: { mode: 'auto' },
  components: [
    { id: 'web', type: 'frontend', label: 'Web UI', icon: 'frontend' },
    { id: 'api', type: 'api', label: '注文 API', sublabel: 'REST / JSON', tag: 'edge' },
    { id: 'worker', type: 'agent', label: 'Order Worker', icon: 'agent' },
    { id: 'db', type: 'database', label: '注文 DB', icon: 'database' },
  ],
  boundaries: [{ kind: 'region', label: '注文サービス', wraps: ['api', 'worker', 'db'] }],
  connections: [
    { id: 'web-api', from: 'web', to: 'api', label: 'HTTPS' },
    { id: 'api-worker', from: 'api', to: 'worker', label: 'enqueue' },
    { id: 'worker-db', from: 'worker', to: 'db', label: 'SQL' },
  ],
};

test('Archify adapter validates and renders a standalone architecture', () => {
  const result = validateArchitecture(fixture);
  assert.deepEqual(result.errors, []);
  const html = renderArchitecture(fixture);
  assert.match(html, /<svg[^>]+viewBox=/);
  assert.match(html, /aria-labelledby="archify-title archify-description"/);
  assert.match(html, /data-archify-no-brand-marks="true"/);
  assert.match(html, /<title id="archify-title">注文処理アーキテクチャ<\/title>/);
  assert.match(html, /archify-icon-database/);
  assert.doesNotMatch(html, /simple-icons|https?:\/\/(?!www\.w3\.org)/i);
});

test('Archify adapter rejects invalid edges and duplicate IDs', () => {
  const invalid = { ...fixture, components: [...fixture.components, { id: 'web', type: 'frontend', label: 'Duplicate' }], connections: [{ from: 'missing', to: 'api' }] };
  const result = validateArchitecture(invalid);
  assert.ok(result.errors.some(error => error.code === 'schema/duplicate-id'));
  assert.ok(result.errors.some(error => error.code === 'schema/connection-from'));
});

test('CLI publishes atomically and reports brand fields as ignored', () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'artifact-diag-archify-'));
  try {
    const input = path.join(scratch, 'diagram.json');
    const output = path.join(scratch, 'diagram.html');
    fs.writeFileSync(input, JSON.stringify({ ...fixture, components: fixture.components.map((c, index) => index === 0 ? { ...c, brand: 'Acme' } : c) }));
    const run = spawnSync(process.execPath, ['plugins/lingmiao-ai-bridge/skills/artifact-diag/runtime/archify/archify-render.mjs', input, output], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    assert.ok(fs.existsSync(output));
    assert.match(fs.readFileSync(output, 'utf8'), /data-archify-no-brand-marks/);
    assert.match(run.stdout, /brand\/ignored/);
  } finally { fs.rmSync(scratch, { recursive: true, force: true }); }
});

test('geometry gates reject overlapping components', () => {
  const diagram = structuredClone(fixture);
  diagram.layout = { mode: 'grid' };
  diagram.components = [
    { id: 'a', type: 'api', label: 'A', pos: [0, 0], size: [100, 60] },
    { id: 'b', type: 'database', label: 'B', pos: [50, 20], size: [100, 60] },
  ];
  diagram.connections = [];
  diagram.boundaries = [];
  assert.ok(validateArchitecture(diagram).errors.some(error => error.code === 'geometry/node-overlap'));
  assert.throws(() => renderArchitecture(diagram), /architecture validation failed/);
});

test('geometry gates reject explicit viewBox overflow and long labels', () => {
  const overflow = structuredClone(fixture);
  overflow.layout = { mode: 'grid' };
  overflow.meta.viewBox = [100, 100];
  overflow.components = [{ id: 'a', type: 'api', label: 'A', pos: [90, 90], size: [40, 40] }];
  overflow.connections = [];
  overflow.boundaries = [];
  assert.ok(validateArchitecture(overflow).errors.some(error => error.code === 'geometry/viewbox-overflow'));

  const label = structuredClone(fixture);
  label.layout = { mode: 'grid' };
  label.components = [{ id: 'a', type: 'api', label: '中文标签中文标签中文标签', pos: [0, 0], size: [80, 40] }];
  label.connections = [];
  label.boundaries = [];
  assert.ok(validateArchitecture(label).errors.some(error => error.code === 'geometry/label-overflow'));
});

test('geometry gates reject routes that cross an unrelated node or enter an anchor from inside', () => {
  const crossing = structuredClone(fixture);
  crossing.layout = { mode: 'grid' };
  crossing.components = [
    { id: 'a', type: 'api', label: 'A', pos: [0, 0], size: [80, 60] },
    { id: 'b', type: 'database', label: 'B', pos: [240, 0], size: [80, 60] },
    { id: 'c', type: 'queue', label: 'C', pos: [140, 0], size: [80, 60] },
  ];
  crossing.connections = [{ id: 'a-b', from: 'a', to: 'b' }];
  crossing.boundaries = [];
  assert.ok(validateArchitecture(crossing).errors.some(error => error.code === 'geometry/edge-crosses-node'));

  const anchor = structuredClone(crossing);
  anchor.components = crossing.components.slice(0, 2);
  anchor.connections = [{ id: 'a-b', from: 'a', to: 'b', fromSide: 'left' }];
  anchor.boundaries = [];
  assert.ok(validateArchitecture(anchor).errors.some(error => error.code === 'geometry/anchor-direction'));
});

test('geometry gates inspect via points and preserve the previous output on failure', () => {
  const diagram = structuredClone(fixture);
  diagram.layout = { mode: 'grid' };
  diagram.components = [
    { id: 'a', type: 'api', label: 'A', pos: [0, 0], size: [80, 60] },
    { id: 'b', type: 'database', label: 'B', pos: [240, 0], size: [80, 60] },
    { id: 'c', type: 'queue', label: 'C', pos: [120, 100], size: [80, 60] },
  ];
  diagram.connections = [{ id: 'a-b', from: 'a', to: 'b', via: [[140, 130]] }];
  diagram.boundaries = [];
  assert.ok(validateArchitecture(diagram).errors.some(error => error.code === 'geometry/edge-crosses-node'));

  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'artifact-diag-geometry-'));
  try {
    const input = path.join(scratch, 'diagram.json');
    const output = path.join(scratch, 'diagram.html');
    fs.writeFileSync(input, JSON.stringify(diagram));
    fs.writeFileSync(output, 'previous-valid-artifact');
    const run = spawnSync(process.execPath, ['plugins/lingmiao-ai-bridge/skills/artifact-diag/runtime/archify/archify-render.mjs', input, output], { encoding: 'utf8' });
    assert.notEqual(run.status, 0);
    assert.equal(fs.readFileSync(output, 'utf8'), 'previous-valid-artifact');
    assert.match(run.stderr, /geometry\/edge-crosses-node/);
  } finally { fs.rmSync(scratch, { recursive: true, force: true }); }
});
