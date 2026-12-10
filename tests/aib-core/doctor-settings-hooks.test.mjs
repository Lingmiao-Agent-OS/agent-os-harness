import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolveRuleContext } from '../../plugins/lingmiao-ai-bridge/scripts/lib/managed-rules.mjs';
import { inspectSettingsReset, manageSettingsReset, restoreSettingsReset } from '../../plugins/lingmiao-ai-bridge/scripts/lib/settings-hooks.mjs';
import { probeContextModeMcp } from '../../plugins/lingmiao-ai-bridge/scripts/lib/components.mjs';

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const plugin = path.join(repository, 'plugins', 'lingmiao-ai-bridge');
const doctor = path.join(plugin, 'scripts', 'doctor.mjs');

function put(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, value);
}
function fixture(t, host = 'claude') {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-settings-hooks-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'project');
  const home = path.join(directory, 'home');
  const pluginRoot = path.join(directory, 'plugin');
  fs.mkdirSync(root, { recursive: true });
  fs.mkdirSync(home, { recursive: true });
  fs.cpSync(plugin, pluginRoot, { recursive: true, filter: (item) => !item.split(path.sep).some((part) => ['archive', 'node_modules'].includes(part)) });
  const env = { ...process.env, HOME: home, AIB_HOST: host, CLAUDE_CONFIG_DIR: path.join(home, '.claude'), CODEX_HOME: path.join(home, '.codex'), CURSOR_CONFIG_DIR: path.join(home, '.cursor'), AIB_PROJECT_ROOT: root, CLAUDE_PLUGIN_ROOT: pluginRoot, AIB_DATA_DIR: path.join(directory, 'private') };
  const context = resolveRuleContext({ pluginRoot, root, host, env });
  return { directory, root, home, pluginRoot, env, context, file: path.join(context.hostRoot, 'settings.json') };
}
function settings(f, extra = {}) {
  return {
    enabledPlugins: { 'aib@lingmiaoai': false, 'other@vendor': true },
    statusLine: { type: 'command', command: 'node /old/aib/claude-hud-statusline.mjs' },
    hooks: {
      SessionStart: [{ matcher: '*', hooks: [
        { type: 'command', command: path.join(f.pluginRoot, 'hooks', 'dispatch.mjs') },
        { type: 'command', command: 'node /third-party/hook.mjs' },
      ] }],
    },
    custom: 'preserve',
    ...extra,
  };
}

test('settings-only reset removes only identifiable AIB settings and preserves hooks and unrelated values', (t) => {
  const f = fixture(t);
  const original = JSON.stringify(settings(f), null, 2) + '\n';
  put(f.file, original);
  const planned = manageSettingsReset({ context: f.context, mode: 'settings', confirm: false });
  assert.equal(planned.status, 'planned');
  assert.equal(planned.executed, false);
  assert.equal(fs.readFileSync(f.file, 'utf8'), original);
  const applied = manageSettingsReset({ context: f.context, mode: 'settings', confirm: true });
  assert.equal(applied.status, 'PASS', JSON.stringify(applied));
  assert.equal(applied.executed, true);
  assert.equal(fs.existsSync(applied.backupPath), true);
  const value = JSON.parse(fs.readFileSync(f.file, 'utf8'));
  assert.deepEqual(value.enabledPlugins, { 'other@vendor': true });
  assert.equal(value.statusLine, undefined);
  assert.equal(value.custom, 'preserve');
  assert.equal(value.hooks.SessionStart[0].hooks.length, 2);
  assert.doesNotMatch(JSON.stringify(applied.plan), /old\/aib/);
  const restored = restoreSettingsReset({ context: f.context, mode: 'settings', backupId: applied.backupId, confirm: true });
  assert.equal(restored.status, 'PASS', JSON.stringify(restored));
  assert.equal(fs.readFileSync(f.file, 'utf8'), original);
});

test('hooks-only reset removes only AIB dispatcher registrations and supports guarded restore', (t) => {
  const f = fixture(t);
  const original = JSON.stringify(settings(f), null, 2) + '\n';
  put(f.file, original);
  const applied = manageSettingsReset({ context: f.context, mode: 'hooks', confirm: true });
  assert.equal(applied.status, 'PASS', JSON.stringify(applied));
  const value = JSON.parse(fs.readFileSync(f.file, 'utf8'));
  assert.equal(value.enabledPlugins['aib@lingmiaoai'], false);
  assert.equal(value.statusLine.command.includes('claude-hud-statusline'), true);
  assert.deepEqual(value.hooks.SessionStart[0].hooks, [{ type: 'command', command: 'node /third-party/hook.mjs' }]);
  const edited = JSON.parse(fs.readFileSync(f.file, 'utf8'));
  edited.custom = 'edited-after-reset';
  put(f.file, JSON.stringify(edited, null, 2) + '\n');
  const blocked = restoreSettingsReset({ context: f.context, mode: 'hooks', backupId: applied.backupId, confirm: true });
  assert.equal(blocked.status, 'BLOCKED');
  assert.equal(blocked.reason, 'SETTINGS_CHANGED_SINCE_RESET');
  const plannedRestore = restoreSettingsReset({ context: f.context, mode: 'hooks', backupId: applied.backupId, confirm: false });
  assert.equal(plannedRestore.status, 'BLOCKED');
});

test('malformed settings and non-Claude hosts fail closed', (t) => {
  const malformed = fixture(t);
  put(malformed.file, JSON.stringify({ hooks: { SessionStart: 'unsafe' } }));
  assert.equal(inspectSettingsReset(malformed.context, { mode: 'hooks' }).status, 'BLOCKED');
  const codex = fixture(t, 'codex');
  put(codex.file, JSON.stringify(settings(codex)));
  const result = inspectSettingsReset(codex.context, { mode: 'settings' });
  assert.equal(result.status, 'NOT_RUN');
  assert.equal(manageSettingsReset({ context: codex.context, mode: 'settings', confirm: true }).executed, false);
});



test('ownership matching ignores third-party lookalike paths and prefix collisions', (t) => {
  const f = fixture(t);
  const value = settings(f, {
    enabledPlugins: { 'other@vendor': true },
    statusLine: { type: 'command', command: 'node /third-party/claude-hud-statusline.mjs' },
    hooks: {
      SessionStart: [{ matcher: '*', hooks: [
        { type: 'command', command: 'node /third-party/aib/tools/dispatch.mjs' },
        { type: 'command', command: 'node /opt/aib-plugin-other/hooks/dispatch.mjs' },
      ] }],
    },
  });
  put(f.file, JSON.stringify(value, null, 2) + '\n');
  assert.equal(inspectSettingsReset(f.context, { mode: 'settings' }).status, 'PASS');
  assert.equal(inspectSettingsReset(f.context, { mode: 'hooks' }).status, 'PASS');
});

test('live Context Mode probe reports initialize, tools/list and clean exit', async (t) => {
  const f = fixture(t);
  const runtime = path.join(f.pluginRoot, 'mcp', 'context-mode', 'scripts');
  put(path.join(runtime, 'runtime.mjs'), 'export function inspectRuntime(){return {ok:true,status:"READY",native:"PASS",checks:[]}}');
  const start = [
    "process.stdin.setEncoding('utf8');",
    "process.stdin.on('data', (chunk) => {",
    "  for (const line of chunk.split('\\n')) {",
    "    if (!line.trim()) continue;",
    "    const message = JSON.parse(line);",
    "    if (message.method === 'initialize') process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:'aib-doctor',result:{protocolVersion:'2024-11-05',capabilities:{tools:{}},serverInfo:{name:'fixture',version:'1'}}}) + '\\n');",
    "    if (message.method === 'tools/list') process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:'aib-doctor',result:{tools:[{name:'ctx_doctor'}]}}) + '\\n');",
    "  }",
    "});",
    "process.stdin.on('end', () => process.exit(0));",
  ].join('\n');
  put(path.join(f.pluginRoot, 'mcp', 'context-mode', 'start.mjs'), start);
  const result = await probeContextModeMcp({ pluginRoot: f.pluginRoot, env: f.env });
  assert.equal(result.status, 'PASS', JSON.stringify(result));
  assert.equal(result.toolCount, 1);
});

test('Doctor CLI exposes planned and confirmed scoped reset actions', (t) => {
  const f = fixture(t);
  put(f.file, JSON.stringify(settings(f), null, 2) + '\n');
  const planned = spawnSync(process.execPath, [doctor, '--reset-hooks', '--json'], { cwd: f.root, env: f.env, encoding: 'utf8' });
  assert.equal(planned.status, 1, planned.stderr);
  assert.equal(JSON.parse(planned.stdout).actions[0].status, 'planned');
  const applied = spawnSync(process.execPath, [doctor, '--reset-hooks', '--confirm', '--json'], { cwd: f.root, env: f.env, encoding: 'utf8' });
  assert.equal(applied.status, 0, applied.stderr);
  const report = JSON.parse(applied.stdout);
  assert.equal(report.actions[0].status, 'PASS');
  assert.ok(report.actions[0].backupId);
  const restored = spawnSync(process.execPath, [doctor, '--restore-hooks', '--backup-id=' + report.actions[0].backupId, '--confirm', '--json'], { cwd: f.root, env: f.env, encoding: 'utf8' });
  assert.equal(restored.status, 1, restored.stderr);
  assert.equal(JSON.parse(restored.stdout).actions[0].status, 'PASS');
});
