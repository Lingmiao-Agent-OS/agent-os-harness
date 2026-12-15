import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runVisualEvidence, parseViewportList } from '../../plugins/lingmiao-ai-bridge/skills/artifact-diag/runtime/artifact-diag-visual.mjs';
import { validateEvidenceRecord } from '../../plugins/lingmiao-ai-bridge/contracts/evidence/validate-evidence.mjs';

const SHA = 'a'.repeat(40);

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-artifact-diag-visual-'));
  const html = path.join(root, 'candidate.html');
  fs.writeFileSync(html, '<!doctype html><html><head><title>Candidate</title></head><body><svg viewBox="0 0 10 10"><title>Candidate</title></svg></body></html>');
  return { root, html };
}

test('visual adapter parses named viewport lists and rejects unsafe sizes', () => {
  assert.deepEqual(parseViewportList('mobile=390x844,desktop=1440x900'), [
    { id: 'mobile', width: 390, height: 844 },
    { id: 'desktop', width: 1440, height: 900 },
  ]);
  assert.throws(() => parseViewportList('tiny=200x300'), /INVALID_VIEWPORTS/);
  assert.throws(() => parseViewportList('mobile=390x844,mobile=390x844'), /DUPLICATE_VIEWPORT_ID/);
});

test('unselected visual capture is explicit NOT_RUN and stays independent of browser setup', async () => {
  const { root, html } = fixture();
  try {
    const result = await runVisualEvidence({ candidate: SHA, html, root, run: false, env: { AIB_PROJECT_ROOT: root } });
    assert.equal(result.record.status, 'NOT_RUN');
    assert.equal(result.record.required, false);
    assert.match(result.record.reason, /No browser flow/);
    assert.deepEqual(validateEvidenceRecord(result.record, { candidate: SHA }), []);
    assert.ok(fs.existsSync(path.join(result.output, 'evidence.json')));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('missing CLI or Chromium is BLOCKED without spawning an installer', async () => {
  const { root, html } = fixture();
  try {
    const result = await runVisualEvidence({ candidate: SHA, html, root, env: { AIB_PROJECT_ROOT: root, PATH: '' } });
    assert.equal(result.record.status, 'BLOCKED');
    assert.equal(result.commands.length, 0);
    assert.match(result.record.reason, /Repair:/);
    assert.deepEqual(validateEvidenceRecord(result.record, { candidate: SHA }), []);
    const files = fs.readdirSync(path.join(result.output, 'artifacts'));
    assert.ok(files.includes('visual-preflight.json'));
    assert.ok(!files.some(file => /install-browser/i.test(file)));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('fake Playwright CLI proves deterministic capture ordering; semantic observation is required for PASS', async () => {
  const { root, html } = fixture();
  const fakeCli = path.join(root, 'fake-playwright-cli.mjs');
  const fakeBrowser = path.join(root, 'fake-chromium');
  const log = path.join(root, 'cli.log');
  const script = `#!/usr/bin/env node\nimport fs from 'node:fs';\nconst args=process.argv.slice(2);\nfs.appendFileSync(process.env.AIB_FAKE_LOG, JSON.stringify(args)+'\\n');\nif(args[0]==='--version'){ console.log('playwright-cli 1.2.3'); process.exit(0);}\nconst file=args.find(value=>value.startsWith('--filename='))?.slice(11);\nif(args[0]==='snapshot' && file) fs.writeFileSync(file, '- document\\n');\nif(args[0]==='screenshot' && file) fs.writeFileSync(file, 'PNG');\nif(args[0]==='console') console.log('0 messages');\nif(args[0]==='requests') console.log('0 requests');\n`;
  fs.writeFileSync(fakeCli, script, { mode: 0o755 });
  fs.writeFileSync(fakeBrowser, '#!/bin/sh\nprintf "Chromium 1.2.3\\n"\n', { mode: 0o755 });
  const core = path.join(root, 'node_modules', 'playwright-core');
  fs.mkdirSync(core, { recursive: true });
  fs.writeFileSync(path.join(core,'package.json'), JSON.stringify({ name:'playwright-core', version:'1.0.0' }));
  fs.writeFileSync(path.join(core,'browsers.json'), JSON.stringify({ browsers:[{ name:'chromium', revision:'100', browserVersion:'1.2.3' }] }));
  try {
    const env = { ...process.env, AIB_PROJECT_ROOT: root, AIB_PLAYWRIGHT_CLI: fakeCli, AIB_PLAYWRIGHT_BROWSER_EXECUTABLE: fakeBrowser, AIB_FAKE_LOG: log };
    const captured = await runVisualEvidence({ candidate: SHA, html, root, env, viewports: 'mobile=390x844' });
    assert.equal(captured.record.status, 'NOT_RUN');
    assert.equal(captured.commands.map(item => item.label).slice(0, 6).join(','), 'open,mobile:resize,mobile:snapshot,mobile:screenshot,mobile:console,mobile:requests');
    assert.match(captured.record.reason, /semantic visual observation/);
    const reviewed = await runVisualEvidence({ candidate: SHA, html, root, env, viewports: 'mobile=390x844', observation: 'mobile 390×844: initial SVG loaded at the expected file URL; labels, viewBox, direction, spacing and clipping match the approved baseline; console and network observations are clean.' });
    assert.equal(reviewed.record.status, 'PASS');
    assert.deepEqual(validateEvidenceRecord(reviewed.record, { candidate: SHA }), []);
    assert.ok(reviewed.record.artifacts.some(file => file.endsWith('.png')));
    const lines = fs.readFileSync(log, 'utf8').trim().split('\n').map(line => JSON.parse(line));
    assert.ok(lines.some(args => args[0] === 'open' && args[1].startsWith('file:///')));
    assert.ok(lines.some(args => args[0] === 'close'));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
