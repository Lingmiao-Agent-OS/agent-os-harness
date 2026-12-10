import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { editCodexHooks, updateCodexConfig } from '../../plugins/lingmiao-ai-bridge/providers/octop-memory/install-codex.mjs';

const installer = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/providers/octop-memory/install-codex.mjs');
const providerRoot = '/new cache/plugins/lingmiao-ai-bridge/providers/octop-memory';
const options = { providerRoot, nodePath: process.execPath };
const oldCapture = 'node "/old cache/plugins/lingmiao-ai-bridge/providers/octop-memory/capture.mjs"';
const oldRecall = 'node "/home/user/.claude/plugins/cache/marketplace/aib/2.8.1/providers/octop-memory/recall.mjs" --host=codex';
const child = (command, extra = '') => `[[hooks.Stop.hooks]]\ntype = "command"\ncommand = ${JSON.stringify(command)}\n${extra}`;

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-octop-installer-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return { dir, target: path.join(dir, 'codex', 'config.toml') };
}
function syntax(text) {
  const parsed = spawnSync('python3', ['-c', 'import json,sys,tomllib; print(json.dumps(tomllib.loads(sys.stdin.read())))'], { input: text, encoding: 'utf8' });
  if (parsed.error?.code === 'ENOENT') return null;
  assert.equal(parsed.status, 0, parsed.stderr);
  return JSON.parse(parsed.stdout);
}

// Regression for the old block splitter: a non-hook table following our command
// must never be included in the deletion span.
test('legacy removal preserves following third-party tables and every unrelated byte', () => {
  const before = '# user preamble\nmodel = "example"\n\n[[hooks.Stop]] # own group note\n'
    + child(oldCapture, 'async = true # retain this comment\n')
    + '\n# third-party note\n[mcp_servers.thirdparty]\ncommand = "node"\nargs = ["worker.mjs"]\n'
    + '\n[profiles.team]\nmodel = "team-model"\n';
  const after = editCodexHooks(before, { ...options, uninstall: true });
  const boundary = '# third-party note\n';
  assert.equal(after.slice(after.indexOf(boundary)), before.slice(before.indexOf(boundary)));
  assert.ok(after.startsWith('# user preamble\nmodel = "example"\n\n'));
  assert.match(after, /# own group note\n/);
  assert.match(after, /# retain this comment\n/);
  assert.doesNotMatch(after, /\[\[hooks\.Stop/);
  syntax(after);
});

test('shared hook groups retain third-party children and configuration while replacing only AIB entries', () => {
  const userChild = child('node "/third party/audit.mjs"', 'timeout = 18\nasync = false\n');
  const before = '[[hooks.Stop]]\nmatcher = "completion"\n' + userChild + '# own note\n' + child(oldCapture)
    + '\n[mcp_servers.keep]\nurl = "https://example.invalid/mcp"\n';
  const after = editCodexHooks(before, options);
  assert.ok(after.includes('[[hooks.Stop]]\nmatcher = "completion"\n' + userChild));
  assert.ok(after.includes('# own note\n'));
  assert.ok(after.includes('[mcp_servers.keep]\nurl = "https://example.invalid/mcp"\n'));
  assert.doesNotMatch(after, /old cache/);
  const parsed = syntax(after);
  if (parsed) {
    assert.equal(parsed.hooks.Stop.length, 2);
    assert.equal(parsed.hooks.Stop[0].hooks[0].timeout, 18);
    assert.equal(parsed.hooks.Stop[1].hooks[0].async, true);
  }
  assert.equal(editCodexHooks(after, options), after);
});

test('old version paths migrate once and repeated installs do not accumulate empty groups', () => {
  const before = '[[hooks.UserPromptSubmit]]\n[[hooks.UserPromptSubmit.hooks]]\ntype = "command"\n'
    + `command = ${JSON.stringify(oldRecall)}\n`
    + '[[hooks.Stop]]\n' + child(oldCapture);
  const after = editCodexHooks(before, options);
  assert.doesNotMatch(after, /old cache|2\.8\.1/);
  assert.equal((after.match(/^\[\[hooks\.UserPromptSubmit\]\]$/gm) || []).length, 1);
  assert.equal((after.match(/^\[\[hooks\.Stop\]\]$/gm) || []).length, 1);
  assert.equal(editCodexHooks(after, options), after);
  const relocated = editCodexHooks(after, { ...options, providerRoot: '/relocated package/providers/octop-memory' });
  assert.doesNotMatch(relocated, /new cache/);
  assert.equal(editCodexHooks(relocated, { ...options, providerRoot: '/relocated package/providers/octop-memory' }), relocated);
  syntax(relocated);
});

test('a foreign plugin with the same script suffix is not claimed', () => {
  const foreign = '[[hooks.Stop]]\n' + child('node "/another-plugin/providers/octop-memory/capture.mjs"');
  assert.equal(editCodexHooks(foreign, { ...options, uninstall: true }), foreign);
  const after = editCodexHooks(foreign, options);
  assert.ok(after.startsWith(foreign));
  syntax(after);
});

test('multiline data with fake table headers and ownership markers is preserved', () => {
  const before = 'model = "example"\nnotes = """\n[[hooks.Stop]]\n# AIB_OCTOP_MEMORY_BEGIN v1\n'
    + 'command = "not an actual command"\n# AIB_OCTOP_MEMORY_END\n"""\n'
    + '[mcp_servers."name]with-bracket"]\nargs = [\n "first", # comment\n "second"\n]\n';
  const after = editCodexHooks(before, options);
  assert.ok(after.startsWith(before));
  assert.equal(editCodexHooks(after, { ...options, uninstall: true }), before);
  syntax(after);
});

test('quoted table keys and comments are handled without rewriting the surrounding TOML', () => {
  const before = '[[ "hooks" . "Stop" ]] # parent note\n'
    + '[[ "hooks" . "Stop" . "hooks" ]] # child note\n'
    + "type = 'command'\n" + `command = ${JSON.stringify(oldCapture)} # command note\n`
    + '\n[untouched]\nvalue = "exact"\n';
  const after = editCodexHooks(before, { ...options, uninstall: true });
  assert.match(after, /# parent note\n# child note\n# command note\n/);
  assert.ok(after.endsWith('\n[untouched]\nvalue = "exact"\n'));
  syntax(after);
});

test('round trips preserve LF, CRLF, empty files and a missing final newline', () => {
  for (const before of ['', 'model = "example"', '# comment\r\nmodel = "example"', '# comment\r\nmodel = "example"\r\n']) {
    const installed = editCodexHooks(before, options);
    assert.equal(editCodexHooks(installed, options), installed);
    assert.equal(editCodexHooks(installed, { ...options, uninstall: true }), before);
    syntax(installed);
  }
});

test('absolute commands safely execute from paths with spaces and apostrophes', t => {
  if (process.platform === 'win32') return t.skip('POSIX quoting fixture; Windows requires native host acceptance');
  const { dir } = fixture(t);
  const ownRoot = path.join(dir, "owner's plugin", 'providers', 'octop-memory');
  fs.mkdirSync(ownRoot, { recursive: true });
  for (const name of ['recall', 'capture']) fs.writeFileSync(path.join(ownRoot, `${name}.mjs`), `process.stdout.write(JSON.stringify({name:${JSON.stringify(name)},args:process.argv.slice(2)}));\n`);
  const installed = editCodexHooks('model = "example"\n', { providerRoot: ownRoot, nodePath: process.execPath });
  const commands = [...installed.matchAll(/^command = (.+)$/gm)].map(match => JSON.parse(match[1]));
  for (let i = 0; i < commands.length; i++) {
    const result = spawnSync(commands[i], { shell: true, cwd: os.tmpdir(), encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { name: i === 0 ? 'recall' : 'capture', args: i === 0 ? ['--host=codex'] : [] });
  }
  assert.equal(editCodexHooks(installed, { providerRoot: ownRoot, nodePath: process.execPath }), installed);
  syntax(installed);
});

test('ambiguous ownership, inline native hook arrays and changed owned commands fail without edits', t => {
  const { target } = fixture(t);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const samples = [
    '# AIB_OCTOP_MEMORY_BEGIN v1\nmodel = "example"\n',
    '[[hooks.Stop]]\n' + child(oldCapture, 'custom_setting = true\n'),
    '[[hooks.Stop]]\n' + child(oldCapture) + '[hooks.Stop.hooks.extra]\nvalue = 1\n',
    'hooks = { Stop = [] }\n',
    '[hooks]\nStop = []\n',
    '[[hooks.Stop]]\nhooks = [{ type = "command", command = ' + JSON.stringify(oldCapture) + ' }]\n',
    '[[hooks.Stop]]\n' + child(oldCapture + ' && echo extra'),
    editCodexHooks('', options).replace('timeout = 10', 'timeout = 10\ncommand = "node other.mjs"'),
  ];
  for (const before of samples) {
    fs.writeFileSync(target, before);
    assert.throws(() => updateCodexConfig(target, options), /no changes|manual migration|ownership/);
    assert.equal(fs.readFileSync(target, 'utf8'), before);
  }
  assert.equal(fs.existsSync(path.join(path.dirname(target), 'aib')), false);
});

test('transactions back up privately, preserve mode and avoid new backups on an idempotent install', t => {
  const { target } = fixture(t);
  const before = '# credentials are retained without logging\nmodel = "example"';
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, before, { mode: 0o640 });
  const installed = updateCodexConfig(target, options);
  assert.equal(installed.status, 'installed');
  assert.equal(fs.readFileSync(installed.backup, 'utf8'), before);
  if (process.platform !== 'win32') {
    assert.equal(fs.statSync(installed.backup).mode & 0o777, 0o600);
    assert.equal(fs.statSync(path.dirname(installed.backup)).mode & 0o777, 0o700);
    assert.equal(fs.statSync(target).mode & 0o777, 0o640);
  }
  const first = fs.readFileSync(target, 'utf8');
  const again = updateCodexConfig(target, options);
  assert.equal(again.status, 'unchanged');
  assert.equal(fs.readFileSync(target, 'utf8'), first);
  assert.equal(fs.readdirSync(path.dirname(installed.backup)).length, 1);
  const removed = updateCodexConfig(target, { ...options, uninstall: true });
  assert.equal(removed.status, 'uninstalled');
  assert.equal(fs.readFileSync(target, 'utf8'), before);
  assert.equal(fs.readFileSync(removed.backup, 'utf8'), first);
  assert.equal(fs.existsSync(target + '.aib-octop.lock'), false);
  assert.equal(fs.readdirSync(path.dirname(target)).filter(name => name.endsWith('.tmp')).length, 0);
  syntax(first);
});

test('dry run and existing locks never write the target or create managed directories', t => {
  const { target } = fixture(t);
  assert.equal(updateCodexConfig(target, { ...options, dryRun: true }).status, 'planned');
  assert.equal(fs.existsSync(path.dirname(target)), false);
  assert.equal(updateCodexConfig(target, { ...options, uninstall: true }).status, 'unchanged');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, 'model = "keep"\n');
  fs.writeFileSync(target + '.aib-octop.lock', 'another writer');
  assert.throws(() => updateCodexConfig(target, options), /locked/);
  assert.equal(fs.readFileSync(target, 'utf8'), 'model = "keep"\n');
  assert.equal(fs.readFileSync(target + '.aib-octop.lock', 'utf8'), 'another writer');
  assert.equal(fs.existsSync(path.join(path.dirname(target), 'aib')), false);
});

test('symlinked targets and private backup directories are not replaced or followed', t => {
  if (process.platform === 'win32') return t.skip('symlink setup requires native Windows privileges');
  const { dir, target } = fixture(t);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const real = path.join(dir, 'real.toml');
  fs.writeFileSync(real, 'model = "keep"\n');
  fs.symlinkSync(real, target);
  assert.throws(() => updateCodexConfig(target, options), /non-regular/);
  assert.equal(fs.readFileSync(real, 'utf8'), 'model = "keep"\n');
  fs.unlinkSync(target);
  const missing = path.join(dir, 'missing.toml');
  fs.symlinkSync(missing, target);
  assert.throws(() => updateCodexConfig(target, options), /non-regular/);
  assert.equal(fs.lstatSync(target).isSymbolicLink(), true);
  assert.equal(fs.readlinkSync(target), missing);
  assert.equal(fs.existsSync(missing), false);
  fs.unlinkSync(target);
  fs.writeFileSync(target, 'model = "keep"\n');
  const elsewhere = path.join(dir, 'elsewhere');
  fs.mkdirSync(elsewhere);
  fs.symlinkSync(elsewhere, path.join(path.dirname(target), 'aib'));
  assert.throws(() => updateCodexConfig(target, options), /backup directory/);
  assert.deepEqual(fs.readdirSync(elsewhere), []);
  assert.equal(fs.readFileSync(target, 'utf8'), 'model = "keep"\n');
  assert.equal(fs.existsSync(target + '.aib-octop.lock'), false);
});

test('explicit CLI uses CODEX_HOME and reports only the transaction summary', t => {
  const { dir, target } = fixture(t);
  const env = { ...process.env, HOME: dir, USERPROFILE: dir, CODEX_HOME: path.dirname(target), CODEX_CONFIG: '' };
  const planned = spawnSync(process.execPath, [installer, '--dry-run'], { env, encoding: 'utf8' });
  assert.equal(planned.status, 0, planned.stderr);
  assert.equal(JSON.parse(planned.stdout).config, target);
  assert.equal(fs.existsSync(target), false);
  const installed = spawnSync(process.execPath, [installer], { env, encoding: 'utf8' });
  assert.equal(installed.status, 0, installed.stderr);
  assert.equal(JSON.parse(installed.stdout).status, 'installed');
  const removed = spawnSync(process.execPath, [installer, '--uninstall'], { env, encoding: 'utf8' });
  assert.equal(removed.status, 0, removed.stderr);
  assert.equal(fs.readFileSync(target, 'utf8'), '');
});
