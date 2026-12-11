import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { resolveRuleContext, inspectBaseline, baselineFallback, migrateUserRules, initProjectRules, restoreManagedRules, listRuleBackups, ruleFingerprint } from '../../plugins/lingmiao-ai-bridge/scripts/lib/managed-rules.mjs';
import { installOCR, managedOcrBinary } from '../../plugins/lingmiao-ai-bridge/providers/ocr/ocr-installer.mjs';
import { inspectOCR, inspectImageMcp, inspectBrowser, inspectCnbCli, contextRegistrations, manageComponent } from '../../plugins/lingmiao-ai-bridge/scripts/lib/components.mjs';
import { browserInstallPlan } from '../../plugins/lingmiao-ai-bridge/providers/browser/browser.mjs';

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const plugin = path.join(repository, 'plugins', 'lingmiao-ai-bridge');
const doctor = path.join(plugin, 'scripts', 'doctor.mjs');
const source = fs.readFileSync(path.join(plugin, 'rules', 'aib-user-p0.md'), 'utf8').trim();
const old = '<!-- AIB_MANAGED_P0_START -->\n<!-- AIB_RULE_VERSION: 0.9 -->\n<!-- AIB_RULE_HASH: old -->\nold baseline\n<!-- AIB_MANAGED_P0_END -->';

function fixture(t, { copyPlugin = false } = {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-doctor-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'project');
  const home = path.join(directory, 'home');
  fs.mkdirSync(root, { recursive: true });
  fs.mkdirSync(home, { recursive: true });
  let pluginRoot = plugin;
  if (copyPlugin) {
    pluginRoot = path.join(directory, 'installed-plugin');
    fs.cpSync(plugin, pluginRoot, { recursive: true, filter: (item) => !item.split(path.sep).some((part) => ['archive', 'node_modules'].includes(part)) });
  }
  const env = { ...process.env, HOME: home, AIB_HOST: 'claude', CLAUDE_CONFIG_DIR: path.join(home, '.claude'), CODEX_HOME: '', CURSOR_CONFIG_DIR: '', AIB_PROJECT_ROOT: root, CLAUDE_PLUGIN_ROOT: pluginRoot, AIB_RULES_FILE: path.join(home, '.claude', 'CLAUDE.md'), AIB_PROJECT_RULES_FILE: path.join(root, 'CLAUDE.md'), AIB_DATA_DIR: path.join(directory, 'private'), AIB_OCR_BIN: path.join(directory, 'missing-ocr'), IMAGE_MCP_KEY: '', AIB_MCP_CONFIG: '' };
  const context = resolveRuleContext({ pluginRoot, root, env });
  return { directory, root, home, pluginRoot, env, context, target: context.target };
}

function put(file, text) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); }
function cli(f, args, entry = doctor) {
  const result = spawnSync(process.execPath, [entry, ...args], { cwd: f.root, env: f.env, encoding: 'utf8', timeout: 20000 });
  assert.equal(result.signal, null, result.stderr);
  return { ...result, report: JSON.parse(result.stdout) };
}

test('Doctor parses actions independently of --json/--confirm ordering and dry-run writes nothing', (t) => {
  const f = fixture(t);
  put(f.target, `user prefix\n${old}\nuser suffix\n`);
  const original = fs.readFileSync(f.target, 'utf8');
  const first = cli(f, ['--json', '--upgrade-rules']);
  const second = cli(f, ['--upgrade-rules', '--json']);
  assert.equal(first.status, 0);
  assert.equal(second.status, 0);
  assert.equal(first.report.actions[0].status, 'planned');
  assert.deepEqual(first.report.actions[0].plan, second.report.actions[0].plan);
  assert.equal(first.report.readOnly, true);
  assert.equal(fs.readFileSync(f.target, 'utf8'), original);
  assert.equal(fs.existsSync(f.env.AIB_DATA_DIR), false);
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
});

test('confirmed migration keeps outside content byte-for-byte and stores only private block backups', (t) => {
  const f = fixture(t);
  const prefix = 'outside secret: user-only-secret\n\n';
  const suffix = '\nthird-party instructions\n';
  put(f.target, prefix + old + suffix);
  const result = cli(f, ['--json', '--confirm', '--upgrade-rules']);
  assert.equal(result.status, 0);
  assert.equal(result.report.readOnly, false);
  const action = result.report.actions[0];
  assert.equal(action.status, 'migrated');
  assert.equal(fs.readFileSync(f.target, 'utf8'), prefix + source + suffix);
  assert.equal(result.report.baseline.status, 'current');
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
  const backup = fs.readFileSync(action.backupPath, 'utf8');
  assert.equal(JSON.parse(backup).block, old);
  assert.doesNotMatch(backup, /user-only-secret|third-party instructions/);
  assert.doesNotMatch(result.stdout, /user-only-secret|old baseline/);
  if (process.platform !== 'win32') assert.equal(fs.statSync(action.backupPath).mode & 0o777, 0o600);
});

test('a modified body with unchanged marker hash is drift and receives a read-only baseline fallback', (t) => {
  const f = fixture(t);
  const edited = source.replace('Preserve user changes', 'Discard user changes');
  put(f.target, edited);
  const state = inspectBaseline(f.context);
  assert.equal(state.status, 'drift');
  assert.notEqual(state.currentHash, state.recordedHash);
  assert.match(baselineFallback(f.context, state), /Preserve user changes/);
  assert.doesNotMatch(baselineFallback(f.context, state), /Discard user changes/);
  assert.equal(fs.readFileSync(f.target, 'utf8'), edited);
  assert.equal(fs.existsSync(f.env.AIB_DATA_DIR), false);
});

test('automatic session synchronization repairs an AIB-owned P0 drift without confirmation', (t) => {
  const f = fixture(t);
  put(f.target, source.replace('Preserve user changes', 'Discard user changes'));
  const result = migrateUserRules(f.context, { forceMigrate: true, automatic: true });
  assert.equal(result.status, 'auto-migrated');
  assert.equal(result.executed, true);
  assert.equal(result.changed, true);
  assert.equal(fs.readFileSync(f.target, 'utf8'), source);
  assert.equal(inspectBaseline(f.context).status, 'current');
});

test('automatic session synchronization installs a missing P0 block', (t) => {
  const f = fixture(t);
  const result = migrateUserRules(f.context, { forceMigrate: true, automatic: true });
  assert.equal(result.status, 'auto-migrated');
  assert.equal(result.executed, true);
  assert.equal(result.changed, true);
  assert.equal(fs.readFileSync(f.target, 'utf8'), source + '\n');
  assert.equal(inspectBaseline(f.context).status, 'current');
});

test('force is an upgrade exception, not first-install or ordinary-repair authorization', (t) => {
  const f = fixture(t);
  const first = cli(f, ['--force-migrate', '--json']);
  assert.notEqual(first.status, 0);
  assert.equal(first.report.actions[0].reason, 'FIRST_INSTALL_REQUIRES_CONFIRMATION');
  assert.equal(fs.existsSync(f.target), false);
  put(f.target, 'unmanaged user content\n');
  const unowned = migrateUserRules(f.context, { forceMigrate: true });
  assert.equal(unowned.error, true);
  assert.equal(fs.readFileSync(f.target, 'utf8'), 'unmanaged user content\n');
  assert.equal(migrateUserRules(f.context, { confirm: true }).status, 'migrated');
  put(f.target, source.replace('Preserve user changes', 'Discard user changes'));
  const repair = migrateUserRules(f.context, { forceMigrate: true });
  assert.equal(repair.reason, 'NOT_A_VERSION_UPGRADE');
  assert.match(fs.readFileSync(f.target, 'utf8'), /Discard user changes/);
});

test('recognized older rules migrate without ordinary confirmation and report the actual write', (t) => {
  const f = fixture(t);
  put(f.target, `keep\n${old}\nafter\n`);
  const result = cli(f, ['--json', '--force-migrate']);
  assert.equal(result.status, 0);
  assert.equal(result.report.readOnly, false);
  assert.equal(result.report.actions[0].forced, true);
  assert.equal(result.report.actions[0].status, 'migrated');
  assert.equal(fs.readFileSync(f.target, 'utf8'), `keep\n${source}\nafter\n`);
});

test('registered missing block is restored only for a detected newer plugin version', (t) => {
  const f = fixture(t, { copyPlugin: true });
  assert.equal(migrateUserRules(f.context, { confirm: true }).status, 'migrated');
  put(f.target, 'new unrelated text\n');
  assert.equal(migrateUserRules(f.context, { forceMigrate: true }).reason, 'NOT_A_VERSION_UPGRADE');
  const manifestFile = path.join(f.pluginRoot, '.claude-plugin', 'plugin.json');
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  const [major, minor, patch] = manifest.version.split('.').map(Number);
  manifest.version = `${major}.${minor}.${patch + 1}`;
  put(manifestFile, JSON.stringify(manifest));
  assert.equal(inspectBaseline(f.context).upgradeEligible, true);
  assert.equal(migrateUserRules(f.context, { forceMigrate: true }).status, 'migrated');
  assert.equal(fs.readFileSync(f.target, 'utf8'), `new unrelated text\n${source}\n`);
});

test('malformed or duplicate markers and invalid shipped source never delete user rules', (t) => {
  const f = fixture(t, { copyPlugin: true });
  for (const content of [`${old}\n${old}`, '<!-- AIB_MANAGED_P0_START -->\nunfinished']) {
    put(f.target, content);
    const result = migrateUserRules(f.context, { confirm: true });
    assert.equal(result.error, true);
    assert.equal(fs.readFileSync(f.target, 'utf8'), content);
  }
  put(f.target, old);
  put(path.join(f.pluginRoot, 'rules', 'aib-user-p0.md'), 'broken source');
  const result = migrateUserRules(f.context, { confirm: true });
  assert.equal(result.reason, 'INVALID_RULE_SOURCE');
  assert.equal(fs.readFileSync(f.target, 'utf8'), old);
});

test('existing transaction lock is respected and never removed by another invocation', (t) => {
  const f = fixture(t);
  put(f.target, old);
  put(`${f.target}.aib-lock`, JSON.stringify({ token: 'another-process', pid: process.pid }));
  const result = cli(f, ['--upgrade-rules', '--confirm', '--json']);
  assert.notEqual(result.status, 0);
  assert.equal(result.report.actions[0].status, 'upgrade_pending');
  assert.equal(result.report.actions[0].reason, 'RULES_LOCKED');
  assert.equal(fs.readFileSync(f.target, 'utf8'), old);
  assert.equal(JSON.parse(fs.readFileSync(`${f.target}.aib-lock`, 'utf8')).token, 'another-process');
});

test('symlink rule targets are rejected instead of following or replacing user links', (t) => {
  const f = fixture(t);
  const other = path.join(f.directory, 'unrelated.md');
  put(other, 'unrelated');
  fs.mkdirSync(path.dirname(f.target), { recursive: true });
  fs.symlinkSync(other, f.target);
  const result = cli(f, ['--upgrade-rules', '--confirm', '--json']);
  assert.notEqual(result.status, 0);
  assert.equal(fs.readFileSync(other, 'utf8'), 'unrelated');
  assert.equal(fs.lstatSync(f.target).isSymbolicLink(), true);
});

test('restore replaces the backed-up AIB block while keeping later unrelated edits', (t) => {
  const f = fixture(t);
  put(f.target, `before\n${old}\nafter\n`);
  const migration = migrateUserRules(f.context, { confirm: true });
  put(f.target, `changed-before\n${source}\nchanged-after\n`);
  const restored = restoreManagedRules(f.context, { confirm: true, backupId: migration.backupId });
  assert.equal(restored.status, 'restored');
  assert.equal(fs.readFileSync(f.target, 'utf8'), `changed-before\n${old}\nchanged-after\n`);
  assert.equal(listRuleBackups(f.context).length, 2);
});

test('user/project backups cannot be mixed, arbitrary files cannot be restored, and corruption is rejected', (t) => {
  const f = fixture(t);
  put(f.target, old);
  migrateUserRules(f.context, { confirm: true });
  const userBefore = fs.readFileSync(f.target, 'utf8');
  const project = initProjectRules(f.context, { confirm: true });
  assert.equal(project.status, 'initialized');
  const wrongScope = restoreManagedRules(f.context, { confirm: true, backupId: project.backupId });
  assert.equal(wrongScope.error, true);
  assert.equal(fs.readFileSync(f.target, 'utf8'), userBefore);
  const arbitrary = path.join(f.directory, 'untrusted.bak');
  put(arbitrary, 'must not replace a user file');
  assert.equal(restoreManagedRules(f.context, { confirm: true, backupId: arbitrary }).reason, 'INVALID_BACKUP_ID');
  const backup = JSON.parse(fs.readFileSync(project.backupPath, 'utf8'));
  backup.block = '<!-- AIB_PROJECT_RULES_START -->\ntampered\n<!-- AIB_PROJECT_RULES_END -->';
  put(project.backupPath, JSON.stringify(backup));
  assert.equal(restoreManagedRules(f.context, { confirm: true, scope: 'project', backupId: project.backupId }).reason, 'INVALID_BACKUP_CONTENT');
});

test('Cursor uses an AIB session baseline and injects it even when its stored hash is current', (t) => {
  const f = fixture(t);
  const env = { ...f.env, AIB_RULES_FILE: '', AIB_HOST: 'cursor', CURSOR_CONFIG_DIR: path.join(f.home, '.cursor') };
  const context = resolveRuleContext({ pluginRoot: plugin, root: f.root, env });
  assert.equal(context.carrier, 'session-context');
  assert.match(context.target, /aib[/\\]user-p0\.md$/);
  assert.equal(migrateUserRules(context, { confirm: true }).status, 'migrated');
  assert.equal(inspectBaseline(context).status, 'current');
  assert.match(baselineFallback(context), /Preserve user changes/);
});

test('a standalone plugin diagnoses from any cwd and treats missing optional providers as nonfatal', (t) => {
  const f = fixture(t, { copyPlugin: true });
  const result = cli(f, ['--json'], path.join(f.pluginRoot, 'scripts', 'doctor.mjs'));
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.report.pluginRoot, f.pluginRoot);
  assert.equal(result.report.readOnly, true);
  assert.equal(result.report.components['image-mcp'].probe, 'NOT_RUN');
  assert.equal(result.report.components.ocr.installed, false);
  assert.equal(fs.existsSync(f.env.AIB_DATA_DIR), false);
});

test('browser diagnostics block on a missing Playwright runtime and expose an explicit repair command', async (t) => {
  const f = fixture(t);
  const result = await inspectBrowser({ context: f.context, env: { ...f.env, AIB_PLATFORM: 'linux', AIB_CONTAINER: '1' }, probe: true });
  assert.equal(result.status, 'BLOCKED');
  assert.match(result.reason, /playwright|package/i);
  assert.match(result.fix, /install/);
});

test('browser install plans are explicit and platform-aware without downloading during inspection', (t) => {
  const f = fixture(t);
  put(path.join(f.root, 'node_modules', 'playwright', 'package.json'), JSON.stringify({ name: 'playwright', version: '1.56.0' }));
  const linux = browserInstallPlan({ context: f.context, env: { ...f.env, AIB_PLATFORM: 'linux', AIB_CONTAINER: '1', AIB_PLAYWRIGHT_CLI: '/missing/playwright-cli' } });
  assert.equal(linux.primary.command, 'npx');
  assert.deepEqual(linux.primary.args.slice(-4), ['cli', 'install-browser', 'chromium', '--with-deps']);
  const mac = browserInstallPlan({ context: f.context, env: { ...f.env, AIB_PLATFORM: 'darwin', AIB_PLAYWRIGHT_CLI: '/missing/playwright-cli' } });
  assert.match(mac.primary.display, /playwright/);
  assert.doesNotMatch(mac.primary.display, /agent-browser/);
});

test('browser diagnosis exposes an explicit CLI bootstrap when no Playwright package or CLI exists', (t) => {
  const f = fixture(t);
  const plan = browserInstallPlan({ context: f.context, env: { ...f.env, AIB_PLATFORM: 'darwin', PATH: f.directory } });
  assert.equal(plan.bootstrap.args.join(' '), 'install -g @playwright/cli@latest');
  assert.match(plan.fix, /npm install -g @playwright\/cli@latest/);
  assert.match(plan.fix, /playwright-cli install-browser chromium/);
});

test('CDP diagnostics require an endpoint and do not attempt local browser downloads', async (t) => {
  const f = fixture(t);
  const missing = await inspectBrowser({ context: f.context, env: { ...f.env, AIB_BROWSER_MODE: 'cdp' }, probe: false });
  assert.equal(missing.status, 'BLOCKED');
  assert.match(missing.fix, /AIB_CDP/);
});

test('CNB CLI diagnostics block with an explicit installation command when absent', (t) => {
  const f = fixture(t);
  const result = inspectCnbCli({ root: f.root, env: { ...f.env, PATH: path.join(f.directory, 'empty-bin') }, probe: true });
  assert.equal(result.status, 'BLOCKED');
  assert.match(result.fix, /@cnbcool\/cnb-cli/);
  const plan = manageComponent({ context: f.context, component: 'cnb-cli', operation: 'install', confirm: false, env: { ...f.env, PATH: path.join(f.directory, 'empty-bin') }, manifest: {} });
  return Promise.resolve(plan).then((action) => {
    assert.equal(action.status, 'planned');
    assert.match(action.plan.args.join(' '), /@cnbcool\/cnb-cli/);
  });
});

test('unsupported component operations do not create fake installed or disabled state', (t) => {
  const f = fixture(t);
  const ledger = path.join(f.root, '.aib-runtime', 'components.json');
  put(ledger, JSON.stringify({ rtk: { status: 'managed' }, 'context-mode': { status: 'disabled-by-mutual-exclusion' } }));
  const before = fs.readFileSync(ledger, 'utf8');
  const result = cli(f, ['--json', '--component=rtk', '--install', '--confirm']);
  assert.notEqual(result.status, 0);
  assert.equal(result.report.actions[0].status, 'blocked');
  assert.match(result.report.actions[0].reason, /CONTEXT_PROVIDER_SWITCH_NOT_IMPLEMENTED/);
  assert.equal(result.report.readOnly, true);
  assert.equal(fs.readFileSync(ledger, 'utf8'), before);
  assert.deepEqual(result.report.contextOutput.providers, ['context-mode']);
});

test('context conflict inspection includes the resident manifest and real JSON registrations', (t) => {
  const f = fixture(t);
  const manifest = JSON.parse(fs.readFileSync(path.join(plugin, '.claude-plugin', 'plugin.json'), 'utf8'));
  put(path.join(f.root, '.mcp.json'), JSON.stringify({ mcpServers: { rtk: { command: 'rtk' }, caveman: { disabled: true, command: 'caveman' } } }));
  const result = contextRegistrations({ ...f.context, env: f.env, manifest });
  assert.equal(result.status, 'FAIL');
  assert.deepEqual(result.providers, ['context-mode', 'rtk']);
});

function ocrFixture(f, body) {
  const binary = path.join(f.directory, 'ocr-fixture');
  put(binary, `#!${process.execPath}\n${body}\n`);
  fs.chmodSync(binary, 0o755);
  return { ...f.env, AIB_OCR_BIN: binary };
}

test('OCR health executes deterministic preview and rule commands and does not forward model credentials', (t) => {
  const f = fixture(t);
  const log = path.join(f.directory, 'ocr-calls.jsonl');
  const env = ocrFixture(f, `const fs=require('node:fs'); const args=process.argv.slice(2); fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({args,key:process.env.OPENAI_API_KEY||null})+'\\n'); if(args[0]==='version') console.log('ocr 0.12.0'); else if(args[1]==='preview') console.log(JSON.stringify({schema_version:'1',mode:'workspace',reviewable_files:[{path:'README.md'}],excluded_files:[]})); else if(args[1]==='rule') console.log(JSON.stringify({schema_version:'1',groups:[{files:['README.md']}]})); else process.exit(7);`);
  env.OPENAI_API_KEY = 'secret-that-must-not-reach-ocr';
  const result = inspectOCR({ root: f.root, env, probe: true });
  assert.equal(result.status, 'READY');
  assert.equal(result.probe, 'PASS');
  assert.equal(result.version, '0.12.0');
  const calls = fs.readFileSync(log, 'utf8').trim().split('\n').map(JSON.parse);
  assert.deepEqual(calls.map((call) => call.args.slice(0, 2)), [['version'], ['delegate', 'preview'], ['delegate', 'rule']]);
  assert.equal(calls.every((call) => call.key === null), true);
  assert.doesNotMatch(JSON.stringify(result), /secret-that-must-not-reach-ocr/);
});

test('OCR unsupported schema or failed commands remain unavailable with safe fallbacks', (t) => {
  const f = fixture(t);
  const env = ocrFixture(f, "if(process.argv.includes('version')) console.log('ocr 0.1.0'); else {console.log('password=never-log-provider-output'); process.exit(3);}");
  const result = inspectOCR({ root: f.root, env, probe: true });
  assert.equal(result.ok, false);
  assert.equal(result.status, 'DELEGATION_UNAVAILABLE');
  assert.deepEqual(result.fallbackProviders, ['manual', 'host']);
  assert.doesNotMatch(JSON.stringify(result), /never-log-provider-output/);
});

test('image configuration never reports placeholder credentials as usable or prints secret URLs', async (t) => {
  const f = fixture(t);
  const manifest = JSON.parse(fs.readFileSync(path.join(plugin, '.claude-plugin', 'plugin.json'), 'utf8'));
  const missing = await inspectImageMcp({ manifest, env: f.env });
  assert.equal(missing.configured, false);
  assert.equal(missing.status, 'MISSING_CREDENTIAL');
  const configured = await inspectImageMcp({ manifest, env: { ...f.env, IMAGE_MCP_KEY: 'private-image-key', IMAGE_MCP_URL: 'https://example.invalid/mcp?token=secret-query' } });
  assert.equal(configured.configured, true);
  assert.equal(configured.ok, false);
  assert.equal(configured.probe, 'NOT_RUN');
  assert.doesNotMatch(JSON.stringify(configured), /private-image-key|secret-query/);
});

async function serverFixture(t, handler) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  return `http://127.0.0.1:${server.address().port}/mcp`;
}

test('authenticated image MCP initialize handles JSON and streaming responses without generating images', async (t) => {
  const f = fixture(t);
  const manifest = JSON.parse(fs.readFileSync(path.join(plugin, '.claude-plugin', 'plugin.json'), 'utf8'));
  for (const streaming of [false, true]) {
    const calls = [];
    const url = await serverFixture(t, (req, res) => {
      let body = '';
      req.on('data', (part) => { body += part; });
      req.on('end', () => {
        calls.push({ authorization: req.headers.authorization, body: JSON.parse(body) });
        const value = { jsonrpc: '2.0', id: 'aib-doctor', result: { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'fixture', version: '1' } } };
        if (streaming) { res.writeHead(200, { 'Content-Type': 'text/event-stream' }); res.write(`data: ${JSON.stringify(value)}\n\n`); }
        else { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(value)); }
      });
    });
    const result = await inspectImageMcp({ manifest, env: { ...f.env, IMAGE_MCP_KEY: 'probe-secret', IMAGE_MCP_URL: url }, probe: true });
    assert.equal(result.ok, true);
    assert.equal(result.probe, 'PASS');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].authorization, 'Bearer probe-secret');
    assert.equal(calls[0].body.method, 'initialize');
    assert.doesNotMatch(JSON.stringify(result), /probe-secret/);
  }
});

test('image authentication and invalid protocol failures never become READY', async (t) => {
  const f = fixture(t);
  const manifest = JSON.parse(fs.readFileSync(path.join(plugin, '.claude-plugin', 'plugin.json'), 'utf8'));
  const url = await serverFixture(t, (_req, res) => { res.writeHead(401); res.end('echoed-secret'); });
  const result = await inspectImageMcp({ manifest, env: { ...f.env, IMAGE_MCP_KEY: 'echoed-secret', IMAGE_MCP_URL: url }, probe: true });
  assert.equal(result.status, 'AUTH_REJECTED');
  assert.equal(result.ok, false);
  assert.doesNotMatch(JSON.stringify(result), /echoed-secret/);
  const invalid = await serverFixture(t, (_req, res) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ jsonrpc: '2.0', id: 'aib-doctor', result: { protocolVersion: '2024-11-05', capabilities: null } })); });
  const malformed = await inspectImageMcp({ manifest, env: { ...f.env, IMAGE_MCP_KEY: 'probe-secret', IMAGE_MCP_URL: invalid }, probe: true });
  assert.equal(malformed.ok, false);
  assert.equal(malformed.status, 'MCP_UNAVAILABLE');
});

test('Context Mode setup is gated by explicit confirmation and verified after execution', async (t) => {
  const f = fixture(t, { copyPlugin: true });
  const runtime = path.join(f.pluginRoot, 'mcp', 'context-mode', 'scripts');
  const installed = path.join(f.directory, 'fixture-installed');
  put(path.join(runtime, 'runtime.mjs'), `import fs from 'node:fs';export function inspectRuntime(){const ok=fs.existsSync(${JSON.stringify(installed)});return {ok,status:ok?'READY':'NOT_READY',native:ok?'PASS':'FAIL',checks:[]}}`);
  put(path.join(runtime, 'setup.mjs'), `import fs from 'node:fs';if(!process.argv.includes('--confirm'))process.exit(9);fs.writeFileSync(${JSON.stringify(installed)},'fixture');console.log(JSON.stringify({status:'installed',changed:true}));`);
  const manifest = JSON.parse(fs.readFileSync(path.join(plugin, '.claude-plugin', 'plugin.json'), 'utf8'));
  const plan = await manageComponent({ context: f.context, component: 'context-mode', operation: 'repair', confirm: false, env: f.env, manifest });
  assert.equal(plan.status, 'planned');
  assert.equal(fs.existsSync(installed), false);
  const live = await manageComponent({ context: f.context, component: 'context-mode', operation: 'repair', confirm: true, env: f.env, manifest });
  assert.equal(live.status, 'installed');
  assert.equal(live.executed, true);
  assert.equal(live.inspection.ok, true);
});

test('a failed runtime setup is not marked installed even if a subprocess prints an optimistic status', async (t) => {
  const f = fixture(t, { copyPlugin: true });
  const runtime = path.join(f.pluginRoot, 'mcp', 'context-mode', 'scripts');
  put(path.join(runtime, 'runtime.mjs'), "export function inspectRuntime(){return {ok:false,status:'NOT_READY',native:'FAIL',checks:[]}}");
  put(path.join(runtime, 'setup.mjs'), "console.log(JSON.stringify({status:'installed',changed:true}));process.exit(1);");
  const manifest = JSON.parse(fs.readFileSync(path.join(plugin, '.claude-plugin', 'plugin.json'), 'utf8'));
  const live = await manageComponent({ context: f.context, component: 'context-mode', operation: 'install', confirm: true, env: f.env, manifest });
  assert.equal(live.status, 'failed');
  assert.equal(live.error, true);
  assert.equal(live.executed, true);
});

test('unknown and conflicting CLI options fail explicitly without writes', (t) => {
  const f = fixture(t);
  for (const args of [['--component=ocr', '--install', '--remove'], ['--json', '--typo'], ['--force-migrate', '--component=ocr'], ['--component'], ['--upgrade-rules', '--restore']]) {
    const result = cli(f, [...args, ...(args.includes('--json') ? [] : ['--json'])]);
    assert.equal(result.status, 2);
    assert.equal(result.report.readOnly, true);
  }
  assert.equal(fs.existsSync(f.target), false);
});

test('scope cannot redirect a user repair and repeated scope is rejected before any write', (t) => {
  const f = fixture(t);
  put(f.target, old);
  put(f.context.projectTarget, 'project text');
  for (const args of [['--repair-rules', '--scope', 'project', '--confirm', '--json'], ['--restore', '--scope', 'user', '--scope', 'project', '--confirm', '--json'], ['--init-project-rules', '--scope=project', '--confirm', '--json']]) {
    const result = cli(f, args);
    assert.equal(result.status, 2);
    assert.equal(result.report.readOnly, true);
  }
  assert.equal(fs.readFileSync(f.target, 'utf8'), old);
  assert.equal(fs.readFileSync(f.context.projectTarget, 'utf8'), 'project text');
  assert.equal(fs.existsSync(f.env.AIB_DATA_DIR), false);
});

test('explicit JSON disables and overrides apply to the resident registration', (t) => {
  const f = fixture(t);
  const manifest = JSON.parse(fs.readFileSync(path.join(plugin, '.claude-plugin', 'plugin.json'), 'utf8'));
  put(path.join(f.context.hostRoot, 'settings.json'), JSON.stringify({ disabledMcpServers: ['context-mode'] }));
  put(path.join(f.root, '.mcp.json'), JSON.stringify({ mcpServers: { rtk: { command: 'rtk' } } }));
  let result = contextRegistrations({ ...f.context, env: f.env, manifest });
  assert.equal(result.status, 'PASS');
  assert.deepEqual(result.providers, ['rtk']);
  fs.unlinkSync(path.join(f.context.hostRoot, 'settings.json'));
  put(path.join(f.root, '.mcp.json'), JSON.stringify({ mcpServers: { 'context-mode': { enabled: false }, rtk: { command: 'rtk' } } }));
  result = contextRegistrations({ ...f.context, env: f.env, manifest });
  assert.equal(result.status, 'PASS');
  assert.deepEqual(result.providers, ['rtk']);
  const codex = contextRegistrations({ ...f.context, host: 'codex', env: f.env, manifest });
  assert.equal(codex.status, 'NOT_RUN');
  assert.ok(codex.uninspectedSources.some((name) => name.endsWith('config.toml')));
});

function releaseFixture(f, { version = '1.14.0', failProbe = false, before = '' } = {}) {
  const body = `#!${process.execPath}\n${before}\nconst args=process.argv.slice(2);if(args[0]==='version')console.log('ocr ${version}');else if(${failProbe})process.exit(8);else if(args[1]==='preview')console.log(JSON.stringify({schema_version:'1',mode:'workspace',reviewable_files:[{path:'README.md'}],excluded_files:[]}));else if(args[1]==='rule')console.log(JSON.stringify({schema_version:'1',groups:[{files:['README.md']}]}));else process.exit(9);\n`;
  const asset = path.join(f.directory, `release-${version}.asset`);
  put(asset, body);
  const file = path.join(f.pluginRoot, 'providers', 'ocr', 'release.json');
  const pin = JSON.parse(fs.readFileSync(file, 'utf8'));
  pin.version = `v${version}`;
  const entry = pin.assets[`${process.platform}-${process.arch}`];
  entry.url = `https://github.com/alibaba/open-code-review/releases/download/${pin.version}/${entry.name}`;
  entry.sha256 = crypto.createHash('sha256').update(body).digest('hex');
  entry.bytes = Buffer.byteLength(body);
  put(file, JSON.stringify(pin));
  return { ...f.env, AIB_OCR_BIN: '', AIB_OCR_ASSET_FILE: asset };
}

test('OCR installation plans do not download, execute or mutate before confirmation', async (t) => {
  const f = fixture(t, { copyPlugin: true });
  const env = releaseFixture(f);
  const result = await installOCR({ context: f.context, env, probe: inspectOCR });
  assert.equal(result.status, 'planned');
  assert.equal(result.executed, false);
  assert.equal(fs.existsSync(f.env.AIB_DATA_DIR), false);
});

test('OCR confirmed installation verifies pinned bytes and actual delegation before private activation', async (t) => {
  const f = fixture(t, { copyPlugin: true });
  const env = releaseFixture(f);
  // An inherited Git work tree must not redirect the installation's synthetic probe.
  env.GIT_WORK_TREE = f.root;
  env.GIT_DIR = path.join(f.directory, 'must-not-be-created.git');
  const result = await installOCR({ context: f.context, env, probe: inspectOCR, confirm: true });
  assert.equal(result.status, 'installed', JSON.stringify(result));
  assert.equal(result.validation.preview, 'PASS');
  assert.equal(result.validation.rules, 'PASS');
  assert.equal(result.validation.scope, 'temporary Git fixture');
  assert.equal(fs.existsSync(env.GIT_DIR), false);
  assert.equal(fs.existsSync(path.join(f.root, '.git')), false);
  const active = managedOcrBinary(f.context.dataDir);
  assert.equal(active.version, 'v1.14.0');
  assert.equal(active.binary, result.binary);
  assert.ok(fs.existsSync(path.join(path.dirname(active.binary), 'LICENSE')));
  assert.ok(fs.existsSync(path.join(path.dirname(active.binary), 'receipt.json')));
  if (process.platform !== 'win32') assert.equal(fs.statSync(active.binary).mode & 0o777, 0o700);
  const retry = await installOCR({ context: f.context, env, probe: inspectOCR, confirm: true });
  assert.equal(retry.status, 'current');
  assert.equal(retry.changed, false);
  assert.equal(managedOcrBinary(f.context.dataDir).binary, active.binary);
});

test('OCR bad checksum is rejected before execution and leaves an active version intact', async (t) => {
  const f = fixture(t, { copyPlugin: true });
  let env = releaseFixture(f);
  assert.equal((await installOCR({ context: f.context, env, probe: inspectOCR, confirm: true })).status, 'installed');
  const activeFile = path.join(f.context.dataDir, 'providers', 'ocr', 'active.json');
  const before = fs.readFileSync(activeFile, 'utf8'), previous = managedOcrBinary(f.context.dataDir);
  const executionMarker = path.join(f.directory, 'must-not-execute');
  env = releaseFixture(f, { version: '1.14.1', before: `require('node:fs').writeFileSync(${JSON.stringify(executionMarker)},'bad')` });
  const bytes = fs.readFileSync(env.AIB_OCR_ASSET_FILE);
  bytes[bytes.length - 2] ^= 1;
  fs.writeFileSync(env.AIB_OCR_ASSET_FILE, bytes);
  const failure = await installOCR({ context: f.context, env, probe: inspectOCR, confirm: true, operation: 'upgrade' });
  assert.equal(failure.status, 'failed');
  assert.equal(failure.reason, 'OCR_CHECKSUM_MISMATCH');
  assert.equal(fs.existsSync(executionMarker), false);
  assert.equal(fs.readFileSync(activeFile, 'utf8'), before);
  assert.equal(managedOcrBinary(f.context.dataDir).binary, previous.binary);
});

test('OCR failed delegation probe does not replace the previous working binary', async (t) => {
  const f = fixture(t, { copyPlugin: true });
  let env = releaseFixture(f);
  assert.equal((await installOCR({ context: f.context, env, probe: inspectOCR, confirm: true })).status, 'installed');
  const previous = managedOcrBinary(f.context.dataDir);
  env = releaseFixture(f, { version: '1.14.1', failProbe: true });
  const result = await installOCR({ context: f.context, env, probe: inspectOCR, confirm: true, operation: 'upgrade' });
  assert.equal(result.status, 'failed');
  assert.equal(result.reason, 'OCR_DELEGATION_PROBE_FAILED');
  assert.equal(managedOcrBinary(f.context.dataDir).binary, previous.binary);
  assert.equal(fs.existsSync(previous.binary), true);
});

test('OCR installation refuses a symlinked provider directory and an existing installation lock', async (t) => {
  const f = fixture(t, { copyPlugin: true });
  const env = releaseFixture(f);
  const outside = path.join(f.directory, 'outside');
  fs.mkdirSync(outside);
  fs.mkdirSync(f.context.dataDir);
  fs.symlinkSync(outside, path.join(f.context.dataDir, 'providers'), 'dir');
  const linked = await installOCR({ context: f.context, env, probe: inspectOCR, confirm: true });
  assert.equal(linked.status, 'failed');
  assert.equal(linked.reason, 'UNSAFE_OCR_DIRECTORY');
  assert.deepEqual(fs.readdirSync(outside), []);
  fs.unlinkSync(path.join(f.context.dataDir, 'providers'));
  const lock = path.join(f.context.dataDir, 'providers', 'ocr', 'install.lock');
  put(lock, JSON.stringify({ token: 'other-installer' }));
  const locked = await installOCR({ context: f.context, env, probe: inspectOCR, confirm: true });
  assert.equal(locked.reason, 'OCR_INSTALL_LOCKED');
  assert.equal(JSON.parse(fs.readFileSync(lock, 'utf8')).token, 'other-installer');
});

test('OCR installation preserves a dangling active metadata link without writing its target', async (t) => {
  const f = fixture(t, { copyPlugin: true });
  const env = releaseFixture(f);
  const directory = path.join(f.context.dataDir, 'providers', 'ocr');
  fs.mkdirSync(directory, { recursive: true });
  const target = path.join(f.directory, 'must-remain-missing.json');
  const active = path.join(directory, 'active.json');
  fs.symlinkSync(target, active);
  const result = await installOCR({ context: f.context, env, probe: inspectOCR, confirm: true });
  assert.equal(result.status, 'failed');
  assert.equal(result.reason, 'UNSAFE_OCR_METADATA');
  assert.equal(result.changed, false);
  assert.equal(fs.lstatSync(active).isSymbolicLink(), true);
  assert.equal(fs.existsSync(target), false);
  assert.deepEqual(fs.readdirSync(directory), ['active.json']);
});
