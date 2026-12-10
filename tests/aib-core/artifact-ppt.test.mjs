import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { renderDeck } from '../../plugins/lingmiao-ai-bridge/skills/artifact-ppt/runtime/deck-renderer.mjs';
import { runGates, validateDeckIR } from '../../plugins/lingmiao-ai-bridge/skills/artifact-ppt/runtime/deck-gates.mjs';

const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const fixturePath = path.join(root, 'plugins/lingmiao-ai-bridge/skills/artifact-ppt/examples/overview.deck.json');
const runtime = path.join(root, 'plugins/lingmiao-ai-bridge/skills/artifact-ppt/runtime/deck-render.mjs');
const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));

function tempDir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'artifact-ppt-')); }

test('artifact-ppt renders a self-contained deck and records calibration boundary', () => {
  const html = renderDeck(fixture);
  const gates = runGates({ deck: fixture, html });
  assert.equal(gates.ok, true, JSON.stringify(gates));
  assert.equal((html.match(/id="deck"/g) || []).length, 1);
  assert.equal((html.match(/data-slide-id=/g) || []).length, fixture.pages.length);
  assert.match(html, /artifact-ppt\/v1/);
  assert.match(html, /addEventListener\('keydown'/);
  assert.equal(gates.calibration, 'NOT_RUN');
  assert.ok(gates.skipped.some(item => item.code === 'CALIBRATION'));
});

test('custom style locks do not inherit stale base colors', () => {
  const deck = structuredClone(fixture);
  deck.style_lock.colors = { bg: '#f8fafc', fg: '#0f172a', accent: '#0f766e', accent_ink: '#ffffff', secondary_text: '#475569', divider: '#cbd5e1' };
  const html = renderDeck(deck);
  const gates = runGates({ deck, html });
  assert.equal(gates.ok, true, JSON.stringify(gates));
  assert.equal(gates.errors.some(item => item.code === 'G09'), false);
});

test('invalid external assets and malformed lists fail closed without throwing', () => {
  const deck = structuredClone(fixture);
  deck.pages[1].blocks[1] = { type: 'list', items: 'not-an-array' };
  assert.ok(validateDeckIR(deck).errors.length > 0);
  const html = '<main id="deck"><img src="./diagram.svg"></main>';
  const gates = runGates({ deck: fixture, html });
  assert.equal(gates.ok, false);
  assert.ok(gates.errors.some(item => item.code === 'P0-EXTERNAL'));
});

test('CLI preserves the previous output when gates fail', () => {
  const dir = tempDir();
  const input = path.join(dir, 'bad.json');
  const output = path.join(dir, 'deck.html');
  const bad = structuredClone(fixture);
  bad.pages[0].blocks[0].text = 'x'.repeat(800);
  fs.writeFileSync(input, JSON.stringify(bad));
  fs.writeFileSync(output, 'previous-valid-artifact');
  const result = spawnSync(process.execPath, [runtime, input, output], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.equal(fs.readFileSync(output, 'utf8'), 'previous-valid-artifact');
});

test('CLI writes a valid output atomically', () => {
  const dir = tempDir();
  const input = path.join(dir, 'deck.json');
  const output = path.join(dir, 'deck.html');
  fs.writeFileSync(input, JSON.stringify(fixture));
  const result = spawnSync(process.execPath, [runtime, input, output], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(fs.readFileSync(output, 'utf8'), /id="deck"/);
  assert.equal(fs.readdirSync(dir).some(name => name.includes('.tmp-')), false);
});

test('fallback text budget catches an unboxed CJK title overflow', () => {
  const deck = structuredClone(fixture);
  delete deck.pages[0].blocks[0].box;
  deck.pages[0].blocks[0].text = '中'.repeat(100);
  const diagnostics = runGates({ deck, html: renderDeck(deck) });
  assert.equal(diagnostics.ok, false);
  assert.ok(diagnostics.errors.some(item => item.code === 'G01'));
});

test('blocked calibration is never reported as a browser pass', () => {
  const diagnostics = runGates({ deck: fixture, html: renderDeck(fixture), calibration: { status: 'BLOCKED', rates: null } });
  assert.equal(diagnostics.calibration, 'BLOCKED');
  assert.ok(diagnostics.skipped.some(item => item.code === 'CALIBRATION'));
});


test('kpi value and label have independent overflow budgets', () => {
  const deck = structuredClone(fixture);
  deck.pages[2].blocks[1].value = '中'.repeat(40);
  const diagnostics = runGates({ deck, html: renderDeck(deck) });
  assert.equal(diagnostics.ok, false);
  assert.ok(diagnostics.errors.some(item => item.code === 'G01'));
});


test('HTML route rejects a non-16:9 canvas until the renderer is parameterized', () => {
  const deck = structuredClone(fixture);
  deck.meta.canvas = { w: 1024, h: 768 };
  assert.ok(validateDeckIR(deck).errors.some(item => item.code === 'schema/canvas-ratio'));
});


test('accent text contrast is checked independently from body contrast', () => {
  const deck = structuredClone(fixture);
  deck.style_lock.colors.accent = '#aaaaaa';
  deck.style_lock.colors.accent_ink = '#ffffff';
  const diagnostics = runGates({ deck, html: renderDeck(deck) });
  assert.ok(diagnostics.errors.some(item => item.code === 'G06'));
});

 
test('unsafe html and diagrams are rejected before rendering', () => {
  const htmlDeck = structuredClone(fixture);
  htmlDeck.pages[0].blocks.push({ type: 'html', html: '<script>alert(1)</script>' });
  assert.ok(validateDeckIR(htmlDeck).errors.some(item => item.code === 'schema/html-unsafe'));
  const svgDeck = structuredClone(fixture);
  svgDeck.pages[0].blocks.push({ type: 'diagram', svg: '<svg><script>alert(1)</script></svg>' });
  assert.ok(validateDeckIR(svgDeck).errors.some(item => item.code === 'schema/diagram-unsafe'));
});

test('duplicate diagram IDs are rejected before composition', () => {
  const deck = structuredClone(fixture);
  deck.pages[0].blocks.push({ type: 'diagram', svg: '<svg><defs><marker id="x"></marker><marker id="x"></marker></defs></svg>' });
  assert.ok(validateDeckIR(deck).errors.some(item => item.code === 'schema/diagram-duplicate-id'));
});

test('delivery decks require an explicit style lock and valid media inputs', () => {
  const deck = structuredClone(fixture);
  delete deck.style_lock;
  assert.ok(validateDeckIR(deck).errors.some(item => item.code === 'schema/style-lock'));
  const imageDeck = structuredClone(fixture);
  imageDeck.pages[0].blocks.push({ type: 'image', src: 'https://example.com/image.png' });
  assert.ok(validateDeckIR(imageDeck).errors.some(item => item.code === 'schema/image-src'));
  const chartDeck = structuredClone(fixture);
  chartDeck.pages[0].blocks.push({ type: 'chart', kind: 'scatter', data: [] });
  assert.ok(validateDeckIR(chartDeck).errors.some(item => item.code === 'schema/chart-kind'));
  assert.ok(validateDeckIR(chartDeck).errors.some(item => item.code === 'schema/chart-data'));
});

test('nested historical calibration records are accepted without silent NaN overflow', () => {
  const calibration = { status: 'PASS', rates: { roles: { title: { cjk_chars_per_100px: 1.5, latin_chars_per_100px: 5 } } } };
  const diagnostics = runGates({ deck: fixture, html: renderDeck(fixture), calibration });
  assert.equal(diagnostics.errors.some(item => item.code === 'G01'), false);
});


test('line and donut charts render dedicated SVG primitives', () => {
  const deck = structuredClone(fixture);
  deck.pages.push(
    { id: 'line-chart', layout: 'chart', blocks: [
      { type: 'title', text: 'Trend', box: { w: 1088, h: 100 } },
      { type: 'chart', kind: 'line', label: 'Trend', data: [{ label: 'A', value: 2 }, { label: 'B', value: 5 }] }
    ] },
    { id: 'donut-chart', layout: 'chart', blocks: [
      { type: 'title', text: 'Mix', box: { w: 1088, h: 100 } },
      { type: 'chart', kind: 'donut', label: 'Mix', totalLabel: '100%', data: [{ label: 'A', value: 2 }, { label: 'B', value: 3 }] }
    ] }
  );
  const html = renderDeck(deck);
  assert.match(html, /<polyline[^>]*stroke="var\(--accent\)"/);
  assert.match(html, /stroke-dasharray=/);
  assert.match(html, /<circle[^>]+stroke="var\(--accent\)"/);
});

test('image layouts preserve copy and require a media block', () => {
  const deck = structuredClone(fixture);
  const image = 'data:image/svg+xml;base64,PHN2Zy8+';
  deck.pages.push(
    { id: 'image-left', layout: 'image-left', blocks: [
      { type: 'image', src: image, alt: 'Architecture' },
      { type: 'title', text: 'Image left' },
      { type: 'body', text: 'Copy remains visible' }
    ] },
    { id: 'image-full', layout: 'image-full', blocks: [
      { type: 'image', src: image, alt: 'Architecture' },
      { type: 'title', text: 'Image full' },
      { type: 'body', text: 'Full width copy remains visible' }
    ] }
  );
  const html = renderDeck(deck);
  assert.match(html, /class="image-left-grid"/);
  assert.match(html, /class="image-full-grid"/);
  assert.match(html, /Copy remains visible/);
  assert.match(html, /Full width copy remains visible/);
  const invalid = structuredClone(fixture);
  invalid.pages.push({ id: 'missing-media', layout: 'image-full', blocks: [{ type: 'title', text: 'No media' }] });
  assert.ok(validateDeckIR(invalid).errors.some(item => item.code === 'schema/layout-media'));
});

test('invalid calibration records fail closed before rendering', () => {
  const dir = tempDir();
  const input = path.join(dir, 'deck.json');
  const output = path.join(dir, 'deck.html');
  const calibration = path.join(dir, 'calibration.json');
  fs.writeFileSync(input, JSON.stringify(fixture));

  for (const record of [
    { status: 'FAIL', rates: null },
    { status: 'PASS', rates: null },
    { status: 'UNKNOWN', rates: { title: 1.5 } },
    { status: 'PASS', rates: { title: -1, body: 3.4 } },
  ]) {
    fs.writeFileSync(output, 'previous-valid-artifact');
    fs.writeFileSync(calibration, JSON.stringify(record));
    const result = spawnSync(process.execPath, [runtime, input, output, '--calibration', calibration], { encoding: 'utf8' });
    assert.notEqual(result.status, 0, JSON.stringify(record));
    assert.equal(fs.readFileSync(output, 'utf8'), 'previous-valid-artifact', JSON.stringify(record));
    assert.match(result.stderr, /calibration record is invalid/, JSON.stringify(record));
  }
});

test('diagnostic calibration states cannot publish a formal deck', () => {
  const dir = tempDir();
  const input = path.join(dir, 'deck.json');
  const output = path.join(dir, 'deck.html');
  const calibration = path.join(dir, 'calibration.json');
  fs.writeFileSync(input, JSON.stringify(fixture));
  for (const record of [
    { status: 'BLOCKED', rates: null },
    { status: 'NOT_RUN', rates: { title: 1.5, body: 3.4 } },
  ]) {
    fs.writeFileSync(output, 'previous-valid-artifact');
    fs.writeFileSync(calibration, JSON.stringify(record));
    const result = spawnSync(process.execPath, [runtime, input, output, '--calibration', calibration], { encoding: 'utf8' });
    assert.notEqual(result.status, 0, JSON.stringify(record));
    assert.equal(fs.readFileSync(output, 'utf8'), 'previous-valid-artifact', JSON.stringify(record));
    assert.match(result.stderr, record.status === 'BLOCKED' ? /browser calibration is BLOCKED/ : /calibration status must be PASS for publish/, JSON.stringify(record));
  }
});

test('valid calibration records are accepted and retained in the render result', () => {
  const dir = tempDir();
  const input = path.join(dir, 'deck.json');
  const output = path.join(dir, 'deck.html');
  const calibration = path.join(dir, 'calibration.json');
  fs.writeFileSync(input, JSON.stringify(fixture));
  fs.writeFileSync(calibration, JSON.stringify({ status: 'PASS', rates: { title: 1.5, body: 3.4, caption: 7.1, kpi: 3.0 } }));
  const result = spawnSync(process.execPath, [runtime, input, output, '--calibration', calibration], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(fs.readFileSync(output, 'utf8'), /id=\"deck\"/);
  assert.match(result.stdout, /\"calibration\": \"PASS\"/);
});
