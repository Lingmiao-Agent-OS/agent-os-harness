import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_VIEWPORTS,
  classifyFindings,
  inspectDocumentSnapshot,
  parseViewportList,
  validateTargetUrl
} from '../../plugins/lingmiao-ai-bridge/skills/dev-prototype/scripts/prototype-audit.mjs';

const plugin = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const script = path.join(plugin, 'skills/dev-prototype/scripts/prototype-audit.mjs');

test('prototype audit exposes the six standard viewport tiers and accepts explicit tiers', () => {
  assert.deepEqual(parseViewportList().map(item => item.width), [360, 390, 768, 1024, 1440, 1920]);
  assert.deepEqual(parseViewportList('phone=360x800,wide=1920x1080'), [
    { id: 'phone', width: 360, height: 800 },
    { id: 'wide', width: 1920, height: 1080 }
  ]);
  assert.throws(() => parseViewportList('phone=200x800'), /INVALID_VIEWPORTS/);
  assert.throws(() => parseViewportList('phone=360x800,phone=390x844'), /DUPLICATE_VIEWPORT_ID/);
});

test('prototype audit rejects unsafe navigation targets', () => {
  assert.equal(validateTargetUrl('https://example.test/path'), 'https://example.test/path');
  assert.throws(() => validateTargetUrl('file:///tmp/page.html'), /UNSAFE_URL_SCHEME/);
  assert.throws(() => validateTargetUrl('javascript:alert(1)'), /UNSAFE_URL_SCHEME/);
  assert.throws(() => validateTargetUrl('not a url'), /INVALID_URL/);
});

test('heuristic findings retain viewport scope and classify high findings as failure', () => {
  const findings = inspectDocumentSnapshot({
    horizontalOverflow: true,
    unsizedMedia: [{ selector: 'img.hero' }],
    missingAlt: [{ selector: 'img.logo' }],
    smallTargets: [{ selector: 'button.icon', width: 24, height: 24 }],
    missingNames: [{ selector: 'button' }],
    focusFailures: 1,
    headingJump: true,
    hasViewportMeta: false,
    lang: '',
    consoleErrors: ['boom'],
    pageError: ''
  }, DEFAULT_VIEWPORTS[0]);
  assert.ok(findings.every(item => item.viewport === 'mobile'));
  assert.equal(classifyFindings(findings), 'FAIL');
  assert.equal(classifyFindings([]), 'PASS');
});

test('audit CLI returns a bounded blocked report when Playwright is unavailable or target is unreachable', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-prototype-audit-'));
  try {
    const result = spawnSync(process.execPath, [script, '--url', 'https://127.0.0.1:1', '--viewports', 'test=360x800', '--out', out, '--json'], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /"status":\s*"(?:BLOCKED|FAIL)"/);
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});
