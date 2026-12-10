import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const pluginRoot = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const setupRoot = path.join(pluginRoot, 'skills', 'cnb-setup');
const driver = path.join(setupRoot, 'driver.mjs');

test('CNB capabilities use the consolidated entrypoints', () => {
  assert.equal(fs.existsSync(path.join(pluginRoot, 'protocols', 'cnb-runtime.md')), true);
  for (const skill of ['cnb-migrate', 'cnb-pr', 'cnb-setup']) {
    assert.equal(fs.existsSync(path.join(pluginRoot, 'skills', skill, 'SKILL.md')), true, skill);
  }
  for (const retired of ['cnb-npc', 'cnb-pipeline', 'cnb-tapd-resource-fetcher']) {
    assert.equal(fs.existsSync(path.join(pluginRoot, 'skills', retired)), false, retired);
  }
  for (const file of [
    'internal/generate.mjs',
    'internal/lint.mjs',
    'internal/spec.mjs',
    'internal/yaml-scan.mjs',
    'validator/validate.js',
  ]) {
    assert.equal(fs.existsSync(path.join(setupRoot, file)), true, file);
  }
});

test('CNB NPC setup creates a lintable temporary project', () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-cnb-'));
  try {
    const setup = spawnSync(process.execPath, [driver, 'setup', cwd], { encoding: 'utf8' });
    assert.equal(setup.status, 0, setup.stderr);
    assert.equal(fs.existsSync(path.join(cwd, 'npc.yml')), true);
    assert.equal(fs.existsSync(path.join(cwd, '.cnb.yml')), true);
    assert.equal(fs.existsSync(path.join(cwd, '.cnb', 'settings.yml')), true);

    const lint = spawnSync(process.execPath, [driver, 'lint', cwd], { encoding: 'utf8' });
    assert.equal(lint.status, 0, lint.stderr || lint.stdout);
    assert.match(lint.stdout, /0 error/);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});


test('CNB generators do not emit retired ZenTao route names', () => {
  for (const file of [
    'skills/cnb-setup/internal/generate.mjs',
    'skills/cnb-setup/internal/spec.mjs',
    'skills/cnb-setup/driver.mjs',
  ]) {
    const source = fs.readFileSync(path.join(pluginRoot, file), 'utf8');
    assert.doesNotMatch(source, /aib:zentao-fix|zentao-fix/);
  }
});
