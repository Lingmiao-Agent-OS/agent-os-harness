import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const repo = path.resolve(import.meta.dirname, '../..');
const source = path.join(repo, 'plugins/lingmiao-ai-bridge');

test('standalone plugin payload runs Doctor, handoff and validation without the repository or archives', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-installed space-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const installed = path.join(root, 'plugin cache/aib/3.0.0');
  const project = path.join(root, 'unrelated project'); fs.mkdirSync(project);
  fs.cpSync(source, installed, { recursive: true, filter: file => !path.relative(source, file).split(path.sep).some(part => ['archive', 'node_modules'].includes(part)) });
  assert.equal(fs.existsSync(path.join(installed, 'archive')), false);
  assert.equal(fs.existsSync(path.join(root, 'scripts')), false);
  const env = { ...process.env, HOME: path.join(root, 'home'), CLAUDE_CONFIG_DIR: path.join(root, 'home/.claude'), CODEX_HOME: '', AIB_HOST: 'claude', AIB_PROJECT_ROOT: project, AIB_DATA_DIR: path.join(root, 'private-aib'), AIB_RULES_FILE: path.join(root, 'home/.claude/CLAUDE.md'), CLAUDE_PLUGIN_ROOT: '', AIB_PLUGIN_ROOT: '' };
  const doctor = spawnSync(process.execPath, [path.join(installed, 'scripts/doctor.mjs'), '--json'], { cwd: project, encoding: 'utf8', env });
  assert.equal(doctor.status, 0, doctor.stderr + doctor.stdout);
  assert.equal(JSON.parse(doctor.stdout).readOnly, true);
  assert.equal(fs.existsSync(env.AIB_RULES_FILE), false);
  const handoff = spawnSync(process.execPath, [path.join(installed, 'scripts/handoff.mjs'), 'installation smoke'], { cwd: project, encoding: 'utf8', env });
  assert.equal(handoff.status, 0, handoff.stderr + handoff.stdout);
  const report = JSON.parse(handoff.stdout);
  assert.ok(fs.existsSync(path.join(project, report.file)));
  assert.equal(fs.existsSync(path.join(installed, '.aib-runtime')), false);
  const validation = spawnSync(process.execPath, [path.join(repo, 'scripts/validate-aib-core.mjs')], { cwd: project, encoding: 'utf8', env: { ...env, AIB_PLUGIN_ROOT: installed } });
  assert.equal(validation.status, 0, validation.stderr);
  assert.equal(JSON.parse(validation.stdout).activeCommands, 3);
});
