import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const repo = path.resolve(import.meta.dirname, '../..');
const plugin = path.join(repo, 'plugins/lingmiao-ai-bridge');
const sync = path.join(repo, '.claude/skills/plugin-dev-sync/scripts/dev-sync.sh');
const rsyncAvailable = spawnSync('rsync', ['--version'], { stdio: 'ignore' }).status === 0;
function temp(t) { const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-maintenance space-')); t.after(() => fs.rmSync(root, { recursive: true, force: true })); return root; }
function put(file, text) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); }
function fixture(t) {
  const root = temp(t), project = path.join(root, 'repo'), config = path.join(root, 'claude config');
  const source = path.join(project, 'plugins/lingmiao-ai-bridge');
  const cache = path.join(config, 'plugins/cache/lingmiaoai/aib/3.0.0');
  put(path.join(source, '.claude-plugin/plugin.json'), '{"version":"3.0.0"}');
  put(path.join(source, 'hooks/cmm/launch.mjs'), '// retained CMM\n');
  put(path.join(source, 'archive/claude-mem/history.txt'), 'historical\n');
  put(path.join(cache, 'archive/keep.txt'), 'unchanged until valid sync\n');
  put(path.join(cache, 'user-sentinel.txt'), 'sentinel\n');
  const run = (...args) => spawnSync('bash', [sync, ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, PROJECT_ROOT: project, CLAUDE_CONFIG_DIR: config } });
  return { project, source, cache, run };
}

test('dev-sync rejects actual retired content before mutating any cache', t => {
  const { source, cache, run } = fixture(t);
  put(path.join(source, 'hooks/cm/old.mjs'), '// retired\n');
  const result = run();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /拒绝同步/);
  assert.equal(fs.readFileSync(path.join(cache, 'archive/keep.txt'), 'utf8'), 'unchanged until valid sync\n');
  assert.equal(fs.readFileSync(path.join(cache, 'user-sentinel.txt'), 'utf8'), 'sentinel\n');
  assert.equal(fs.existsSync(path.join(cache, 'hooks/cmm/launch.mjs')), false);
});

test('dev-sync retains CMM and excludes archives in an actual rsync', { skip: !rsyncAvailable && 'rsync unavailable; CI installs it for this integration fixture' }, t => {
  const { cache, run } = fixture(t);
  const result = run();
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.equal(fs.readFileSync(path.join(cache, 'hooks/cmm/launch.mjs'), 'utf8'), '// retained CMM\n');
  assert.equal(fs.existsSync(path.join(cache, 'archive')), false);
});

test('dev-sync copies live Git files but excludes ignored and deleted paths', { skip: !rsyncAvailable && 'rsync unavailable' }, t => {
  const { project, source, cache, run } = fixture(t);
  const git = (...args) => {
    const result = spawnSync('git', ['-C', project, ...args], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  };
  const ignored = 'skills/old-local/SKILL.md';
  const edited = 'hooks/cmm/launch.mjs';
  const deleted = 'scripts/deleted.mjs';
  const added = 'commands/new note.md';
  git('init', '--quiet');
  put(path.join(project, '.gitignore'), '**/skills/old-local/\n');
  put(path.join(source, deleted), 'tracked but removed before sync\n');
  git('add', '--', 'plugins/lingmiao-ai-bridge');
  put(path.join(source, ignored), 'ignored local copy\n');
  put(path.join(cache, ignored), 'left over from a previous sync\n');
  put(path.join(cache, deleted), 'still installed before sync\n');
  fs.unlinkSync(path.join(source, deleted));
  put(path.join(source, edited), 'unstaged edit\n');
  fs.chmodSync(path.join(source, edited), 0o644);
  put(path.join(cache, edited), 'installed version\n');
  fs.chmodSync(path.join(cache, edited), 0o600);
  put(path.join(source, added), 'untracked, not ignored\n');
  for (const runtime of ['.in_use/marker', 'node_modules/local.txt', 'hooks/node_modules/local.txt']) {
    put(path.join(source, runtime), 'do not copy\n');
    put(path.join(cache, runtime), 'keep host file\n');
  }
  const result = run();
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.equal(fs.existsSync(path.join(cache, ignored)), false, 'ignored source leaked into cache');
  assert.equal(fs.existsSync(path.join(cache, deleted)), false, 'deleted tracked file remained installed');
  assert.equal(fs.readFileSync(path.join(cache, edited), 'utf8'), 'unstaged edit\n');
  assert.equal(fs.statSync(path.join(cache, edited)).mode & 0o777, 0o600);
  assert.equal(fs.readFileSync(path.join(cache, added), 'utf8'), 'untracked, not ignored\n');
  assert.equal(fs.statSync(path.join(cache, added)).mode & 0o077, 0);
  for (const runtime of ['.in_use/marker', 'node_modules/local.txt', 'hooks/node_modules/local.txt']) {
    assert.equal(fs.readFileSync(path.join(cache, runtime), 'utf8'), 'keep host file\n');
  }
});

test('dev-sync dry run previews deletion without touching the cache', { skip: !rsyncAvailable && 'rsync unavailable' }, t => {
  const { cache, run } = fixture(t);
  put(path.join(cache, 'archive/legacy.log'), 'retired artifact\n');
  const preview = run('--dry-run');
  assert.equal(preview.status, 0, preview.stderr + preview.stdout);
  assert.equal(fs.readFileSync(path.join(cache, 'archive/legacy.log'), 'utf8'), 'retired artifact\n');
  assert.equal(fs.readFileSync(path.join(cache, 'user-sentinel.txt'), 'utf8'), 'sentinel\n');
  assert.equal(fs.existsSync(path.join(cache, 'hooks/cmm/launch.mjs')), false);
  assert.match(preview.stdout, /delet\w*.*archive\/legacy\.log/);
  const applied = run();
  assert.equal(applied.status, 0, applied.stderr + applied.stdout);
  assert.equal(fs.existsSync(path.join(cache, 'archive')), false);
});

test('metadata audit derives native names from routes and never edits discovered skills', t => {
  const root = temp(t), installed = path.join(root, 'plugin'), project = path.join(root, 'project');
  fs.cpSync(path.join(plugin, 'hooks/skill-metadata-guard'), path.join(installed, 'hooks/skill-metadata-guard'), { recursive: true });
  put(path.join(installed, 'config/aib-routes.json'), JSON.stringify({ routes: [{ name: 'dev-review' }] }));
  const native = path.join(installed, 'skills/dev-review/SKILL.md');
  const extra = path.join(project, '.claude/skills/unregistered/SKILL.md');
  const body = '---\nname: dev-review\ndescription: Review code.\n---\nReview\n';
  put(native, body); put(extra, body.replaceAll('dev-review', 'unregistered'));
  const run = spawnSync(process.execPath, [path.join(installed, 'hooks/skill-metadata-guard/check-disable-flag.js'), '--check'], { cwd: root, encoding: 'utf8', env: { ...process.env, CLAUDE_PLUGIN_ROOT: installed, AIB_PROJECT_ROOT: project } });
  assert.equal(run.status, 0, run.stderr);
  const report = JSON.parse(run.stdout);
  assert.equal(report.readOnly, true); assert.equal(report.scanned, 2);
  assert.deepEqual(report.modified, []);
  assert.equal(report.findings.some(item => item.name === 'dev-review'), false);
  assert.equal(fs.readFileSync(native, 'utf8'), body);
  assert.equal(fs.readFileSync(extra, 'utf8'), body.replaceAll('dev-review', 'unregistered'));
});

test('the installed command set and diagram rules do not depend on archived material', () => {
  assert.deepEqual(fs.readdirSync(path.join(plugin, 'commands')).sort(), ['doctor.md', 'go.md', 'handoff.md']);
  const skill = fs.readFileSync(path.join(plugin, 'skills/artifact-diag/SKILL.md'), 'utf8');
  assert.doesNotMatch(skill, /archive\//);
  assert.match(skill, /adapting an existing AIB diagram/);
  assert.ok(fs.existsSync(path.join(plugin, 'protocols/retired-entries.md')));
});
