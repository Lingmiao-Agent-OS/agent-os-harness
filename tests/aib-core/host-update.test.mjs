import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inspectHostUpdate, applyHostUpdate, compareVersions } from '../../plugins/lingmiao-ai-bridge/scripts/lib/host-update.mjs';

function writeJSON(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value));
}

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-host-update-'));
  const hostRoot = path.join(root, '.claude');
  const marketplaceRoot = path.join(root, 'marketplace');
  writeJSON(path.join(hostRoot, 'plugins', 'installed_plugins.json'), {
    plugins: { 'aib@lingmiaoai': [{ version: '3.0.0', scope: 'user' }] },
  });
  writeJSON(path.join(hostRoot, 'plugins', 'known_marketplaces.json'), {
    lingmiaoai: { installLocation: marketplaceRoot, lastUpdated: '2026-11-22T00:00:00Z' },
  });
  writeJSON(path.join(marketplaceRoot, '.claude-plugin', 'marketplace.json'), {
    plugins: [{ name: 'aib', version: '3.1.0' }],
  });
  return { root, hostRoot };
}

test('reports an available Harness update from the cached Claude marketplace catalog', () => {
  const f = fixture();
  const report = inspectHostUpdate({
    context: { host: 'claude', hostRoot: f.hostRoot },
    manifest: { name: 'aib', version: '3.0.0' },
  });
  assert.equal(report.status, 'AVAILABLE');
  assert.equal(report.availableVersion, '3.1.0');
  assert.equal(report.upgradeCommand, 'claude plugin update aib@lingmiaoai');
  fs.rmSync(f.root, { recursive: true, force: true });
});

test('version ordering never treats an earlier prerelease as a loaded target release', () => {
  assert.equal(compareVersions('3.1.0-beta.1', '3.1.0'), -1);
  assert.equal(compareVersions('3.1.0-beta.1', '3.1.0-beta.2'), -1);
  assert.equal(compareVersions('3.1.0-beta.10', '3.1.0-beta.2'), 1);
  assert.equal(compareVersions('3.1.0-alpha.1', '3.1.0-alpha'), 1);
  assert.equal(compareVersions('3.1.0-1', '3.1.0-alpha'), -1);
  assert.equal(compareVersions('3.1.0+build.2', '3.1.0+build.1'), 0);
  assert.equal(compareVersions('3.1.1', '3.1.0'), 1);
  assert.equal(compareVersions('3.1.0-beta..1', '3.1.0'), null);
});

test('reports the current Harness version when the catalog matches', () => {
  const f = fixture();
  writeJSON(path.join(f.root, 'marketplace', '.claude-plugin', 'marketplace.json'), {
    plugins: [{ name: 'aib', version: '3.0.0' }],
  });
  const report = inspectHostUpdate({
    context: { host: 'claude', hostRoot: f.hostRoot },
    manifest: { name: 'aib', version: '3.0.0' },
  });
  assert.equal(report.status, 'CURRENT');
  fs.rmSync(f.root, { recursive: true, force: true });
});

test('falls back to the single-plugin marketplace version when the entry omits it', () => {
  const f = fixture();
  writeJSON(path.join(f.root, 'marketplace', '.claude-plugin', 'marketplace.json'), {
    version: '3.1.0',
    plugins: [{ name: 'aib' }],
  });
  const report = inspectHostUpdate({
    context: { host: 'claude', hostRoot: f.hostRoot },
    manifest: { name: 'aib', version: '3.0.0' },
  });
  assert.equal(report.status, 'AVAILABLE');
  assert.equal(report.availableVersion, '3.1.0');
  fs.rmSync(f.root, { recursive: true, force: true });
});

test('does not infer update state for an unsupported host', () => {
  const report = inspectHostUpdate({
    context: { host: 'cursor', hostRoot: '/tmp/cursor' },
    manifest: { name: 'aib', version: '3.0.0' },
  });
  assert.equal(report.status, 'NOT_RUN');
});


test('automatically invokes the native Claude plugin manager without a shell', () => {
  const f = fixture();
  const bin = path.join(f.root, 'claude-stub');
  const log = path.join(f.root, 'args.log');
  fs.writeFileSync(bin, `#!/bin/sh
printf '%s\\n' "$@" > "\${AIB_TEST_LOG}"
`);
  fs.chmodSync(bin, 0o700);
  const report = applyHostUpdate({
    context: { host: 'claude', hostRoot: f.hostRoot, root: f.root },
    manifest: { name: 'aib', version: '3.0.0' },
    env: { ...process.env, AIB_CLAUDE_BIN: bin, AIB_TEST_LOG: log },
  });
  assert.equal(report.status, 'UPDATED');
  assert.equal(report.attempted, true);
  assert.equal(fs.readFileSync(log, 'utf8'), 'plugin\nupdate\naib@lingmiaoai\n');
  fs.rmSync(f.root, { recursive: true, force: true });
});

test('failed native host updates remain blocked', () => {
  const f = fixture();
  const bin = path.join(f.root, 'claude-fail');
  fs.writeFileSync(bin, '#!/bin/sh\nexit 7\n');
  fs.chmodSync(bin, 0o700);
  const report = applyHostUpdate({
    context: { host: 'claude', hostRoot: f.hostRoot, root: f.root },
    manifest: { name: 'aib', version: '3.0.0' },
    env: { ...process.env, AIB_CLAUDE_BIN: bin },
  });
  assert.equal(report.status, 'BLOCKED');
  assert.equal(report.exitCode, 7);
  fs.rmSync(f.root, { recursive: true, force: true });
});

test('missing and timed-out native host commands return BLOCKED', t => {
  const f = fixture();
  t.after(() => fs.rmSync(f.root, { recursive: true, force: true }));
  const context = { host: 'claude', hostRoot: f.hostRoot, root: f.root };
  const manifest = { name: 'aib', version: '3.0.0' };
  const missing = applyHostUpdate({ context, manifest, env: { ...process.env, AIB_CLAUDE_BIN: path.join(f.root, 'missing') } });
  assert.equal(missing.status, 'BLOCKED');
  assert.equal(missing.errorCode, 'ENOENT');
  const bin = path.join(f.root, 'claude-timeout');
  fs.writeFileSync(bin, '#!/bin/sh\nexec sleep 5\n');
  fs.chmodSync(bin, 0o700);
  const timedOut = applyHostUpdate({ context, manifest, timeoutMs: 30, env: { ...process.env, AIB_CLAUDE_BIN: bin } });
  assert.equal(timedOut.status, 'BLOCKED');
  assert.equal(timedOut.errorCode, 'ETIMEDOUT');
});
