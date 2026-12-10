import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { resolveProjectRoot, runtimePath } from '../../plugins/lingmiao-ai-bridge/scripts/lib/project-storage.mjs';
import { resolveRuleContext } from '../../plugins/lingmiao-ai-bridge/scripts/lib/managed-rules.mjs';
import { writeBrowserRecord } from '../../plugins/lingmiao-ai-bridge/providers/browser/browser.mjs';

const plugin = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const visual = path.join(plugin, 'skills/dev-discover/visual-companion');
function fixture(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'aib storage '));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const root = path.join(temp, 'project with spaces');
  const nested = path.join(root, 'packages', 'app');
  const home = path.join(temp, 'home');
  fs.mkdirSync(nested, { recursive: true }); fs.mkdirSync(home);
  const env = { ...process.env, HOME: home, USERPROFILE: home, AIB_PROJECT_ROOT: '', AIB_RULES_FILE: '', AIB_DATA_DIR: '', AIB_PROJECT_RULES_FILE: '', CLAUDE_CONFIG_DIR: path.join(home, '.claude'), CODEX_HOME: '', CURSOR_CONFIG_DIR: '', CLAUDE_PLUGIN_ROOT: plugin };
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: root, env, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr); return result.stdout.trim();
  };
  git('init');
  git('-c', 'user.name=Storage Test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-m', 'initial');
  return { temp, root, nested, home, env, git };
}

test('project root discovery respects nested cwd, explicit overrides and independent Git worktrees', t => {
  const f = fixture(t);
  assert.equal(resolveProjectRoot({ cwd: f.nested, env: f.env }), f.root);
  assert.equal(resolveProjectRoot({ root: f.nested, env: f.env }), f.root);
  assert.equal(resolveProjectRoot({ cwd: f.nested, env: { ...f.env, AIB_PROJECT_ROOT: '.' } }), f.nested);
  const worktree = path.join(f.temp, 'second worktree');
  f.git('worktree', 'add', '--detach', worktree, 'HEAD');
  const subdir = path.join(worktree, 'packages', 'app'); fs.mkdirSync(subdir, { recursive: true });
  assert.equal(resolveProjectRoot({ cwd: subdir, env: f.env }), worktree);
  assert.notEqual(runtimePath(worktree), runtimePath(f.root));
  assert.equal(resolveProjectRoot({ cwd: subdir, env: { ...f.env, GIT_DIR: path.join(f.root, '.git'), GIT_WORK_TREE: f.root } }), worktree);
  assert.equal(resolveProjectRoot({ cwd: f.home, env: f.env }), f.home);
});

test('project root discovery preserves a POSIX directory name ending in a space', { skip: process.platform === 'win32' }, t => {
  const f = fixture(t);
  const root = path.join(f.temp, 'trailing project ');
  const nested = path.join(root, 'nested');
  fs.mkdirSync(nested, { recursive: true });
  const initialized = spawnSync('git', ['init'], { cwd: root, env: f.env, encoding: 'utf8' });
  assert.equal(initialized.status, 0, initialized.stderr);
  assert.equal(resolveProjectRoot({ cwd: nested, env: f.env }), root);
  assert.equal(resolveProjectRoot({ root, env: f.env }), root);
});

test('runtime paths reject traversal, absolute paths and symlinked runtime directories', t => {
  const f = fixture(t);
  assert.equal(runtimePath(f.root, 'state', 'CURRENT_STATE.md'), path.join(f.root, '.aib-runtime/state/CURRENT_STATE.md'));
  for (const value of ['../state', 'state/../../file', 'state\\..\\file', '/tmp/file', 'C:\\temp\\file', 'bad\0name']) {
    assert.throws(() => runtimePath(f.root, value), { code: 'INVALID_RUNTIME_PATH' });
  }
  if (process.platform !== 'win32') {
    fs.symlinkSync(f.home, path.join(f.root, '.aib-runtime'));
    assert.throws(() => runtimePath(f.root, 'state'), { code: 'UNSAFE_RUNTIME_PATH' });
    fs.unlinkSync(path.join(f.root, '.aib-runtime'));
    fs.mkdirSync(path.join(f.root, '.aib-runtime'));
    fs.symlinkSync(f.home, path.join(f.root, '.aib-runtime', 'handoff'));
    assert.throws(() => runtimePath(f.root, 'handoff', 'index.json'), { code: 'UNSAFE_RUNTIME_PATH' });
  }
});

test('Doctor context, browser record and handoff agree on the project root from a subdirectory', t => {
  const f = fixture(t);
  const context = resolveRuleContext({ pluginRoot: plugin, root: f.nested, host: 'claude', env: f.env });
  assert.equal(context.root, f.root);
  assert.equal(context.projectTarget, path.join(f.root, 'CLAUDE.md'));
  const browser = writeBrowserRecord({ context: { root: f.nested }, env: f.env, result: { status: 'PASS' } });
  assert.equal(browser, runtimePath(f.root, 'browser.json'));
  const summary = runtimePath(f.root, 'state', 'CURRENT_STATE.md');
  fs.mkdirSync(path.dirname(summary), { recursive: true }); fs.writeFileSync(summary, 'private local summary body');
  const legacy = runtimePath(f.root, 'handoff', 'legacy', 'old.md');
  fs.mkdirSync(path.dirname(legacy), { recursive: true }); fs.writeFileSync(legacy, 'private legacy body');
  const result = spawnSync(process.execPath, [path.join(plugin, 'scripts/handoff.mjs'), '--recover'], { cwd: f.nested, env: f.env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.localSummary, path.relative(f.root, summary));
  assert.deepEqual(report.legacyCandidates, [path.relative(f.root, legacy)]);
  const text = fs.readFileSync(path.join(f.root, report.file), 'utf8');
  assert.match(text, /CURRENT_STATE\.md/); assert.match(text, /legacy[/\\]old\.md/);
  assert.doesNotMatch(text, /private local summary body|private legacy body/);
  assert.equal(fs.existsSync(path.join(f.nested, '.aib-runtime')), false);
  assert.equal(fs.existsSync(runtimePath(f.root, 'checkpoint.json')), false);
});

test('handoff ignores inherited Git repository and config overrides for both its path and evidence', t => {
  const a = fixture(t), b = fixture(t);
  a.git('branch', '-m', 'project-a');
  b.git('branch', '-m', 'project-b');
  a.git('-c', 'user.name=Storage Test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-m', 'unique A commit');
  b.git('-c', 'user.name=Storage Test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-m', 'unique B commit');
  fs.writeFileSync(path.join(a.root, 'only-a.txt'), 'A');
  fs.writeFileSync(path.join(b.root, 'only-b.txt'), 'B');
  const commitA = a.git('rev-parse', 'HEAD'), commitB = b.git('rev-parse', 'HEAD');
  assert.notEqual(commitA, commitB);
  for (const overrides of [
    { GIT_DIR: path.join(b.root, '.git'), GIT_WORK_TREE: b.root, GIT_INDEX_FILE: path.join(b.root, '.git', 'index') },
    { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.worktree', GIT_CONFIG_VALUE_0: b.root },
    { GIT_CONFIG_PARAMETERS: `'core.worktree=${b.root}'` },
  ]) {
    const env = { ...a.env, ...overrides };
    assert.equal(resolveProjectRoot({ cwd: a.nested, env }), a.root);
    const result = spawnSync(process.execPath, [path.join(plugin, 'scripts/handoff.mjs'), '--recover'], { cwd: a.nested, env, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    const text = fs.readFileSync(path.join(a.root, report.file), 'utf8');
    assert.ok(text.includes(`- project: ${a.root}\n`));
    assert.ok(text.includes(`- commit: ${commitA}\n`));
    assert.match(text, /- branch: project-a\n/);
    assert.match(text, /\?\? only-a\.txt/);
    assert.ok(!text.includes(commitB));
    assert.doesNotMatch(text, /project-b|only-b\.txt/);
    assert.equal(fs.existsSync(path.join(b.root, '.aib-runtime')), false);
  }
});

test('visual companion uses the project runtime by default and stop preserves sessions in temporary projects', { skip: process.platform === 'win32' }, async t => {
  const f = fixture(t);
  const child = spawn('bash', [path.join(visual, 'start-server.sh'), '--foreground'], {
    cwd: f.nested, env: { ...f.env, BRAINSTORM_DIR: '', BRAINSTORM_PORT: '', BRAINSTORM_TOKEN: '', BRAINSTORM_OPEN: '', CODEX_CI: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let session, info, stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk; });
  t.after(() => {
    if (session) spawnSync('bash', [path.join(visual, 'stop-server.sh'), session], { encoding: 'utf8' });
    child.kill();
  });
  info = await new Promise((resolve, reject) => {
    let output = '';
    const timeout = setTimeout(() => reject(new Error(`Companion did not start: ${stderr}`)), 10000);
    child.on('error', error => { clearTimeout(timeout); reject(error); });
    child.on('exit', code => { clearTimeout(timeout); reject(new Error(`Companion exited ${code}: ${stderr}`)); });
    child.stdout.on('data', chunk => {
      output += chunk;
      for (const line of output.split('\n')) {
        try { const value = JSON.parse(line); if (value.type === 'server-started') { clearTimeout(timeout); resolve(value); } } catch { /* Wait for a complete line. */ }
      }
    });
  });
  session = path.dirname(info.state_dir);
  assert.equal(path.dirname(session), runtimePath(f.root, 'brainstorm'));
  assert.equal(fs.existsSync(path.join(f.nested, '.aib-runtime')), false);
  const content = path.join(info.screen_dir, 'selection.html'); fs.writeFileSync(content, '<p>Keep this choice.</p>');
  const stopped = spawnSync('bash', [path.join(visual, 'stop-server.sh'), session], { encoding: 'utf8', timeout: 7000 });
  assert.equal(stopped.status, 0, stopped.stderr + stopped.stdout);
  assert.equal(fs.readFileSync(content, 'utf8'), '<p>Keep this choice.</p>');
  assert.equal(fs.existsSync(path.join(info.state_dir, 'server-stopped')), true);
});

test('visual companion refuses linked port/token files without changing external content or permissions', { skip: process.platform === 'win32' }, t => {
  for (const [name, original] of [['.last-port', 'USER-CONTENT'], ['.last-token', 'USER-CONTENT'], ['.last-token', 'a'.repeat(64)]]) {
    const f = fixture(t);
    const brainstorm = runtimePath(f.root, 'brainstorm'); fs.mkdirSync(brainstorm, { recursive: true });
    const outside = path.join(f.temp, 'user-content');
    fs.writeFileSync(outside, original); fs.chmodSync(outside, 0o644);
    fs.symlinkSync(outside, path.join(brainstorm, name));
    const env = { ...f.env, BRAINSTORM_PORT: '', BRAINSTORM_TOKEN: '', BRAINSTORM_OPEN: '', CODEX_CI: '',
      BRAINSTORM_DIR: path.join(brainstorm, 'direct-session'),
      BRAINSTORM_PORT_FILE: path.join(brainstorm, '.last-port'), BRAINSTORM_TOKEN_FILE: path.join(brainstorm, '.last-token') };
    for (const [command, args] of [
      ['bash', [path.join(visual, 'start-server.sh'), '--foreground']],
      [process.execPath, [path.join(visual, 'server.cjs')]],
    ]) {
      const result = spawnSync(command, args, { cwd: f.nested, env, encoding: 'utf8', timeout: 5000 });
      assert.equal(result.error, undefined, result.error?.message);
      assert.equal(result.status, 1, result.stderr + result.stdout);
      assert.doesNotMatch(result.stdout, /server-started/);
      assert.match(result.stderr, /UNSAFE_(?:RUNTIME_PATH|BRAINSTORM_STATE_FILE)/);
      assert.equal(fs.readFileSync(outside, 'utf8'), original);
      assert.equal(fs.statSync(outside).mode & 0o777, 0o644);
      assert.equal(fs.lstatSync(path.join(brainstorm, name)).isSymbolicLink(), true);
    }
  }
});

test('direct visual startup rejects non-regular port/token state', t => {
  const f = fixture(t);
  const unsafe = runtimePath(f.root, 'brainstorm', '.last-token'); fs.mkdirSync(unsafe, { recursive: true });
  const result = spawnSync(process.execPath, [path.join(visual, 'server.cjs')], {
    cwd: f.nested, encoding: 'utf8', timeout: 5000,
    env: { ...f.env, BRAINSTORM_DIR: path.join(f.temp, 'session'), BRAINSTORM_PORT_FILE: '', BRAINSTORM_TOKEN_FILE: unsafe, BRAINSTORM_TOKEN: 'explicit-token-does-not-bypass-validation' },
  });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /UNSAFE_BRAINSTORM_STATE_FILE/);
  assert.doesNotMatch(result.stdout, /server-started/);
  assert.equal(fs.statSync(unsafe).isDirectory(), true);
});
