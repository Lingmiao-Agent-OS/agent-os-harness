import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const plugin = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const doctor = path.join(plugin, 'scripts', 'doctor.mjs');
const bundle = path.join(plugin, 'components', 'claude-hud');
const id = 'aib@lingmiaoai';
const [major, minor] = process.versions.node.split('.').map(Number);
const requiresHudNode = { skip: major < 22 || (major === 22 && minor < 18) ? 'HUD 需要 Node.js 22.18+' : false };
const putJson = (file, value) => fs.writeFileSync(file, JSON.stringify(value) + '\n');
const getJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aib-hud space-'"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const project = path.join(root, 'project');
  const config = path.join(root, 'config');
  const plugins = path.join(config, 'plugins');
  fs.mkdirSync(project);
  fs.mkdirSync(plugins, { recursive: true });
  const registry = path.join(plugins, 'installed_plugins.json');
  const install = (installPath, scope = 'user') => putJson(registry, { version: 2, plugins: { [id]: [{ scope, installPath }] } });
  install(plugin);
  const env = { ...process.env, HOME: root, USERPROFILE: root, CLAUDE_CONFIG_DIR: config, CLAUDE_CODE_PLUGIN_CACHE_DIR: '', CLAUDE_PLUGIN_ROOT: plugin, AIB_PROJECT_ROOT: project, AIB_DATA_DIR: path.join(config, 'aib'), AIB_RULES_FILE: path.join(config, 'CLAUDE.md'), CODEX_HOME: '', CURSOR_CONFIG_DIR: '', IMAGE_MCP_KEY: '', CLAUDE_HUD_DISABLE: '', COLUMNS: '120' };
  function cli(...args) {
    const result = spawnSync(process.execPath, [doctor, '--host=claude', '--json', ...args], { cwd: project, encoding: 'utf8', env, timeout: 15000 });
    assert.equal(result.signal, null, result.stderr);
    assert.ifError(result.error);
    return { ...result, report: JSON.parse(result.stdout) };
  }
  return { root, project, config, plugins, registry, install, env, cli, settings: path.join(config, 'settings.json'), launcher: path.join(config, 'aib', 'claude-hud-statusline.mjs'), preset: path.join(plugins, 'claude-hud', 'config.json') };
}

const hud = '--component=claude-hud';

test('Doctor 只读检查识别随包 HUD，非 Claude 宿主跳过', (t) => {
  const f = fixture(t);
  const health = f.cli('--diagnose', '--read-only').report;
  assert.equal(health.readOnly, true);
  assert.ok(health.storage.gitignore);
  assert.equal(health.components['claude-hud'].bundled, true);
  assert.equal(health.components['claude-hud'].version, '0.15.0');
  assert.equal(health.components['claude-hud'].liveStatusLine, 'NOT_RUN');
  if (requiresHudNode.skip) {
    assert.equal(health.components['claude-hud'].reason, 'HUD_NODE_TOO_OLD');
    assert.equal(health.components['claude-hud'].verificationStatus, 'BLOCKED');
    assert.equal(f.cli(hud, '--install', '--confirm').report.readOnly, true);
  }
  const cursor = spawnSync(process.execPath, [doctor, '--host=cursor', hud, '--install', '--confirm', '--json'], { cwd: f.project, env: f.env, encoding: 'utf8' });
  assert.equal(JSON.parse(cursor.stdout).actions[0].status, 'SKIPPED');
  assert.equal(fs.existsSync(f.settings), false);
  assert.equal(fs.existsSync(f.launcher), false);
});

test('预览不写入；确认后配置原生状态栏和简体中文预设；再次应用不写入', requiresHudNode, (t) => {
  const f = fixture(t);
  const kept = { env: { EXAMPLE_SECRET: 'not-for-doctor-output' }, hooks: { Stop: [] } };
  putJson(f.settings, kept);
  const before = fs.readFileSync(f.settings, 'utf8');
  const dry = f.cli(hud, '--install');
  assert.equal(dry.status, 0);
  assert.equal(dry.report.actions[0].status, 'planned');
  assert.match(dry.report.actions[0].plan.diff.statusLine, /新增/);
  assert.equal(dry.report.readOnly, true);
  assert.equal(fs.readFileSync(f.settings, 'utf8'), before);
  assert.equal(fs.existsSync(f.launcher), false);
  assert.equal(fs.existsSync(f.preset), false);
  const live = f.cli(hud, '--install', '--confirm');
  assert.equal(live.status, 0, live.report.actions[0].reason);
  assert.equal(live.report.actions[0].verificationStatus, 'PASS');
  assert.equal(live.report.actions[0].inspection.liveStatusLine, 'NOT_RUN');
  assert.doesNotMatch(live.stdout, /not-for-doctor-output/);
  const { statusLine, ...other } = getJson(f.settings);
  assert.deepEqual(other, kept);
  assert.equal(statusLine.type, 'command');
  assert.match(statusLine.command, /claude-hud-statusline\.mjs/);
  assert.doesNotMatch(statusLine.command, /[\\/]cache[\\/]/);
  assert.deepEqual(getJson(f.preset), getJson(path.join(bundle, 'aib-default-config.json')));
  assert.equal(f.cli(hud, '--repair', '--confirm').report.readOnly, true);
  assert.equal(f.cli(hud, '--upgrade', '--confirm').report.readOnly, true);
});

test('只迁移已识别的 2.x 命令；私有备份仅含原 statusLine 且已有偏好不变', requiresHudNode, (t) => {
  const f = fixture(t);
  const command = `node "${path.join(f.plugins, 'cache', 'lingmiaoai', 'aib', '2.4.75', 'bin', 'aib-statusline.mjs')}"`;
  const old = { type: 'command', command, padding: 2 };
  putJson(f.settings, { statusLine: old, extra: true });
  fs.mkdirSync(path.dirname(f.preset));
  fs.writeFileSync(f.preset, '{"language":"zh-Hant"}\n');
  const preview = f.cli(hud, '--check');
  assert.equal(preview.report.actions[0].inspection.reason, 'HUD_LEGACY_BINDING');
  assert.match(preview.report.actions[0].inspection.plan.command, /--repair/);
  assert.doesNotMatch(preview.stdout, /aib-statusline\.mjs/);
  const { report } = f.cli(hud, '--repair', '--confirm');
  assert.deepEqual(getJson(report.actions[0].backupPath), { statusLine: old });
  if (process.platform !== 'win32') assert.equal(fs.statSync(report.actions[0].backupPath).mode & 0o777, 0o600);
  assert.equal(getJson(f.settings).statusLine.padding, 2);
  assert.equal(getJson(f.settings).extra, true);
  assert.equal(fs.readFileSync(f.preset, 'utf8'), '{"language":"zh-Hant"}\n');
});

test('不覆盖第三方命令、无效设置、项目级安装或已有锁', requiresHudNode, (t) => {
  const f = fixture(t);
  const custom = { statusLine: { type: 'command', command: 'other-statusline private-example' } };
  putJson(f.settings, custom);
  let result = f.cli(hud, '--repair', '--confirm');
  assert.equal(result.report.actions[0].reason, 'HUD_EXISTING_STATUSLINE');
  assert.doesNotMatch(result.stdout, /private-example/);
  assert.deepEqual(getJson(f.settings), custom);
  fs.writeFileSync(f.settings, '{ bad json');
  assert.equal(f.cli(hud, '--repair', '--confirm').report.actions[0].reason, 'HUD_UNSAFE_SETTINGS');
  assert.equal(fs.readFileSync(f.settings, 'utf8'), '{ bad json');
  putJson(f.settings, {});
  f.install(plugin, 'project');
  assert.equal(f.cli(hud, '--install', '--confirm').report.actions[0].reason, 'HUD_USER_INSTALL_REQUIRED');
  f.install(plugin);
  fs.mkdirSync(path.dirname(f.launcher));
  const lock = path.join(path.dirname(f.launcher), 'claude-hud.lock');
  fs.writeFileSync(lock, 'owned by another process');
  assert.equal(f.cli(hud, '--install', '--confirm').report.actions[0].reason, 'HUD_SETUP_LOCKED');
  assert.equal(fs.readFileSync(lock, 'utf8'), 'owned by another process');
  assert.equal(fs.existsSync(f.launcher), false);
  assert.deepEqual(getJson(f.settings), {});
});

test('原生 statusLine 命令渲染真实 HUD，AIB 升级后无需重写命令', requiresHudNode, (t) => {
  const f = fixture(t);
  assert.equal(f.cli(hud, '--install', '--confirm').status, 0);
  const settings = fs.readFileSync(f.settings, 'utf8');
  const newPath = path.join(f.root, 'next plugin');
  const newBundle = path.join(newPath, 'components', 'claude-hud');
  fs.mkdirSync(path.dirname(newBundle), { recursive: true });
  fs.cpSync(bundle, newBundle, { recursive: true });
  f.install(newPath);
  const input = JSON.stringify({ model: { display_name: 'HUDFixture' }, cwd: f.project, workspace: { current_dir: f.project }, context_window: { used_percentage: 42, context_window_size: 200000 }, session_id: 'aib-hud-fixture' });
  const { command } = JSON.parse(settings).statusLine;
  const options = { input, env: f.env, cwd: f.project, encoding: 'utf8', timeout: 15000 };
  const render = (env) => process.platform === 'win32'
    ? spawnSync('powershell', ['-NoProfile', '-Command', command], { ...options, env })
    : spawnSync('/bin/bash', ['-c', command], { ...options, env });
  const output = render(f.env);
  assert.equal(output.status, 0, output.stderr);
  assert.match(output.stdout, /HUDFixture/);
  assert.match(output.stdout, /42%/);
  assert.equal(fs.readFileSync(f.settings, 'utf8'), settings);
  assert.equal(render({ ...f.env, CLAUDE_HUD_DISABLE: '1' }).stdout, '');
});
