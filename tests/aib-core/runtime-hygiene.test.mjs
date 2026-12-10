import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runtimeHygiene, inspectLegacyRuntime, migrateLegacyRuntime, legacyRuntimeTarget, IGNORE_MARKERS } from '../../plugins/lingmiao-ai-bridge/scripts/lib/runtime-hygiene.mjs';

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const plugin = path.join(repository, 'plugins/lingmiao-ai-bridge');
const doctor = path.join(plugin, 'scripts/doctor.mjs');
const put = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };

function fixture(t, { initialized = true } = {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-storage-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'project'), home = path.join(directory, 'home');
  fs.mkdirSync(root); fs.mkdirSync(home);
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_'))), HOME: home, AIB_PROJECT_ROOT: root, AIB_HOST: 'claude', CLAUDE_CONFIG_DIR: path.join(home, '.claude'), CODEX_HOME: '', AIB_DATA_DIR: path.join(directory, 'private'), CLAUDE_PLUGIN_ROOT: plugin, AIB_RULES_FILE: path.join(home, '.claude', 'CLAUDE.md'), IMAGE_MCP_KEY: '' };
  const context = { root }, file = path.join(root, '.gitignore');
  const git = (...args) => {
    const result = spawnSync('git', ['-C', root, ...args], { env, encoding: 'utf8', timeout: 10000 });
    assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
    return result.stdout;
  };
  if (initialized) git('init', '--quiet');
  return { root, home, directory, env, context, file, git };
}

function runDoctor(f, args, cwd = f.root) {
  const result = spawnSync(process.execPath, [doctor, ...args, '--json'], { cwd, env: f.env, encoding: 'utf8', timeout: 20000 });
  assert.equal(result.signal, null, result.stderr);
  return { ...result, report: JSON.parse(result.stdout) };
}

test('default hygiene adds portable ignores, preserves user CRLF text and is idempotent', t => {
  const f = fixture(t), original = '# User rules\r\nbuild/\r\n!docs/\r\n';
  put(f.file, original);
  let result = runtimeHygiene(f.context, { write: true, env: f.env });
  assert.equal(result.status, 'PASS', JSON.stringify(result));
  assert.equal(result.changed, true); assert.equal(result.executed, true);
  const written = fs.readFileSync(f.file, 'utf8');
  assert.ok(written.startsWith(original));
  assert.equal(written.replaceAll('\r\n', '').includes('\n'), false);
  assert.match(written, /\/\.aib-runtime\//); assert.match(written, /\/\.lingmiao\//);
  for (const name of ['.aib-runtime/checkpoint.json', '.lingmiao/config.toml', '.octop-memory.json']) assert.equal(f.git('check-ignore', '--no-index', name).trim(), name);
  result = runtimeHygiene(f.context, { write: true, env: f.env });
  assert.equal(result.changed, false); assert.equal(result.executed, false);
  assert.equal(fs.readFileSync(f.file, 'utf8'), written);
  assert.equal(written.split(IGNORE_MARKERS.start).length, 2);
});

test('Doctor preserves existing managed comments and permissions when adding rules', t => {
  const f = fixture(t);
  const original = `${IGNORE_MARKERS.start}\n# keep this comment\n/.lingmiao/\n${IGNORE_MARKERS.end}\n`;
  put(f.file, original);
  if (process.platform !== 'win32') fs.chmodSync(f.file, 0o664);
  const mode = fs.statSync(f.file).mode & 0o777;
  const result = runtimeHygiene(f.context, { write: true, env: f.env });
  assert.equal(result.status, 'PASS', JSON.stringify(result));
  assert.equal(fs.readFileSync(f.file, 'utf8'), original.replace(IGNORE_MARKERS.end, `/.aib-runtime/\n/.octop-memory.json\n/.octop-memory/\n${IGNORE_MARKERS.end}`));
  assert.equal(fs.statSync(f.file).mode & 0o777, mode);
});

test('read-only and non-Git diagnostics create no file or runtime directory', t => {
  const f = fixture(t);
  const result = runtimeHygiene(f.context, { env: f.env });
  assert.equal(result.status, 'NOT_RUN'); assert.equal(result.missing.length, 4);
  assert.equal(fs.existsSync(f.file), false);
  const plain = fixture(t, { initialized: false });
  const skipped = runtimeHygiene(plain.context, { write: true, env: plain.env });
  assert.equal(skipped.reason, 'NOT_A_GIT_WORKTREE');
  assert.equal(skipped.executed, false);
  assert.deepEqual(fs.readdirSync(plain.root), []);
});

test('already shared ignored directories are not duplicated, but global excludes become portable', t => {
  const f = fixture(t);
  put(f.file, '.aib-runtime/\n');
  const excludes = path.join(f.home, 'ignore'); put(excludes, '.lingmiao/\n');
  f.git('config', 'core.excludesFile', excludes);
  const result = runtimeHygiene(f.context, { write: true, env: f.env });
  assert.equal(result.status, 'PASS', JSON.stringify(result));
  const written = fs.readFileSync(f.file, 'utf8');
  assert.equal(written.match(/aib-runtime/g).length, 1);
  assert.match(written, /\/\.lingmiao\//);
});

test('partial directory ignores are repaired according to Git semantics', t => {
  const f = fixture(t);
  put(f.file, '.lingmiao/*.log\n');
  put(path.join(f.root, '.lingmiao/config.toml'), 'local = true\n');
  const result = runtimeHygiene(f.context, { write: true, env: f.env });
  assert.equal(result.status, 'PASS');
  assert.equal(f.git('check-ignore', '.lingmiao/config.toml').trim(), '.lingmiao/config.toml');
  assert.ok(fs.readFileSync(f.file, 'utf8').startsWith('.lingmiao/*.log\n'));
});

test('intentional negation exceptions and ambiguous managed blocks are never overwritten', t => {
  for (const input of ['!.lingmiao/config.toml\n', '!.aib-runtime/\n', '!**/.lingmiao/config.toml\n', `${IGNORE_MARKERS.start}\n/.lingmiao/\n`, `${IGNORE_MARKERS.start}\n/.lingmiao/\n${IGNORE_MARKERS.end}\n${IGNORE_MARKERS.end}\n`]) {
    const f = fixture(t); put(f.file, input);
    const result = runtimeHygiene(f.context, { write: true, env: f.env });
    assert.equal(result.status, 'BLOCKED', input + JSON.stringify(result));
    assert.equal(result.changed, false); assert.equal(result.executed, false);
    assert.equal(fs.readFileSync(f.file, 'utf8'), input);
  }
});

test('complex user exceptions are preserved for existing and future local files', t => {
  for (const exception of ['!/.lingmiao/[ab].toml', '!/.lingmiao/[!x].toml', '!/.[al]*/config.toml', '!**/config.toml', '!/.aib-runtime/**/accepted?.md']) {
    const f = fixture(t), text = `${exception}\n`;
    put(f.file, text); put(path.join(f.root, '.lingmiao/a.toml'), 'user included');
    const result = runtimeHygiene(f.context, { write: true, env: f.env });
    assert.equal(result.status, 'BLOCKED', exception + JSON.stringify(result));
    assert.equal(result.executed, false); assert.ok(result.negationConflicts.length > 0);
    assert.equal(fs.readFileSync(f.file, 'utf8'), text);
  }
  const nested = fixture(t), nestedRoot = path.join(nested.root, 'apps', 'one'); fs.mkdirSync(nestedRoot, { recursive: true });
  put(nested.file, '!/apps/*/.lingmiao/[ab].toml\n');
  assert.equal(runtimeHygiene({ root: nestedRoot }, { write: true, env: nested.env }).status, 'BLOCKED');
  const unrelated = fixture(t); put(unrelated.file, '!/docs/[ab].md\n');
  assert.equal(runtimeHygiene(unrelated.context, { write: true, env: unrelated.env }).status, 'PASS');
  const examples = fixture(t); put(examples.file, '.env\n!**/.env.example\n');
  assert.equal(runtimeHygiene(examples.context, { write: true, env: examples.env }).status, 'PASS');
  const included = fixture(t); put(included.file, '.env\n!**/.env.example\n');
  put(path.join(included.root, '.lingmiao/.env.example'), 'actual included file');
  assert.equal(runtimeHygiene(included.context, { write: true, env: included.env }).status, 'BLOCKED');
});

test('tracked local files are reported without mutating the index or hiding formal artifacts', t => {
  const f = fixture(t);
  for (const name of ['.lingmiao/config.toml', '.aib-runtime/checkpoint.json', 'CURRENT_STATE.md', 'docs/review.md', '.superpowers/state/KNOWN_FAILURES.md']) put(path.join(f.root, name), 'keep\n');
  f.git('add', '.'); const before = f.git('ls-files', '--stage');
  const result = runtimeHygiene(f.context, { write: true, env: f.env });
  assert.deepEqual(result.trackedPaths, ['.aib-runtime/checkpoint.json', '.lingmiao/config.toml']);
  assert.equal(f.git('ls-files', '--stage'), before);
  for (const name of ['CURRENT_STATE.md', 'docs/review.md', '.superpowers/state/KNOWN_FAILURES.md']) {
    const probe = spawnSync('git', ['-C', f.root, 'check-ignore', '--no-index', name], { env: f.env });
    assert.equal(probe.status, 1, name);
  }
});

test('legacy paths are ignored precisely on discovery, while durable knowledge stays visible', t => {
  const f = fixture(t);
  for (const name of ['.superpowers/state/CURRENT_STATE.md', '.superpowers/state/KNOWN_FAILURES.md', '.superpowers/state/LEARNING_BACKLOG.md', '.superpowers/handoff/old.md', '.aib/brainstorm/session.html']) put(path.join(f.root, name), name);
  const result = runtimeHygiene(f.context, { write: true, env: f.env });
  assert.equal(result.status, 'PASS', JSON.stringify(result));
  assert.ok(result.rules.includes('/.superpowers/state/CURRENT_STATE.md'));
  assert.ok(result.rules.includes('/.superpowers/handoff/'));
  assert.ok(!result.rules.includes('/.superpowers/'));
  for (const name of ['.superpowers/state/KNOWN_FAILURES.md', '.superpowers/state/LEARNING_BACKLOG.md']) assert.equal(spawnSync('git', ['-C', f.root, 'check-ignore', name], { env: f.env }).status, 1);
});

test('explicit nested project roots use anchored escaped rules in the Git root', t => {
  const f = fixture(t), nested = path.join(f.root, 'apps', 'client [one]'); fs.mkdirSync(nested, { recursive: true });
  const result = runtimeHygiene({ root: nested }, { write: true, env: f.env });
  assert.equal(result.status, 'PASS', JSON.stringify(result));
  assert.equal(result.gitRoot, fs.realpathSync(f.root));
  assert.equal(fs.existsSync(path.join(nested, '.gitignore')), false);
  assert.equal(f.git('check-ignore', 'apps/client [one]/.lingmiao/config.toml').trim(), 'apps/client [one]/.lingmiao/config.toml');
  const rootAgain = runtimeHygiene(f.context, { write: true, env: f.env });
  assert.equal(rootAgain.status, 'PASS');
  assert.equal(f.git('check-ignore', 'apps/client [one]/.aib-runtime/checkpoint.json').trim(), 'apps/client [one]/.aib-runtime/checkpoint.json');
});

test('Doctor preserves a subproject ignore exception before the runtime exists', t => {
  const f = fixture(t), root = path.join(f.root, 'apps', 'client');
  const file = path.join(root, '.gitignore'), text = '!/.aib-runtime/**/custom?.md\n';
  put(file, text);
  const result = runtimeHygiene({ root }, { write: true, env: f.env });
  assert.equal(result.status, 'BLOCKED');
  assert.equal(result.reason, 'EXPLICIT_GITIGNORE_NEGATION');
  assert.equal(result.negationConflicts[0].source, 'apps/client/.gitignore');
  assert.equal(fs.readFileSync(file, 'utf8'), text);
  assert.equal(fs.existsSync(f.file), false);
});

test('Doctor resolves a project reached through a directory alias', { skip: process.platform === 'win32' }, t => {
  const f = fixture(t), root = path.join(f.root, 'app');
  fs.mkdirSync(root);
  const alias = path.join(f.directory, 'alias');
  fs.symlinkSync(f.root, alias, 'dir');
  const result = runtimeHygiene({ root: path.join(alias, 'app') }, { write: true, env: f.env });
  assert.equal(result.status, 'PASS', JSON.stringify(result));
  assert.equal(result.gitRoot, fs.realpathSync(f.root));
  assert.equal(f.git('check-ignore', 'app/.aib-runtime/checkpoint.json').trim(), 'app/.aib-runtime/checkpoint.json');
});

test('subproject paths that cannot be encoded as one ignore rule are not written', { skip: process.platform === 'win32' }, t => {
  const f = fixture(t), root = path.join(f.root, 'app\nwith a line break');
  fs.mkdirSync(root);
  const result = runtimeHygiene({ root }, { write: true, env: f.env });
  assert.equal(result.reason, 'UNREPRESENTABLE_GITIGNORE_PATH');
  assert.equal(fs.existsSync(f.file), false);
});

test('symlinked, non-UTF8, read-only .gitignore and existing locks fail safely', t => {
  const f = fixture(t), outside = path.join(f.directory, 'outside-ignore'); put(outside, 'outside');
  fs.symlinkSync(outside, f.file);
  assert.equal(runtimeHygiene(f.context, { write: true, env: f.env }).status, 'BLOCKED');
  assert.equal(fs.readFileSync(outside, 'utf8'), 'outside'); fs.unlinkSync(f.file);
  fs.writeFileSync(f.file, Buffer.from([255, 254]));
  assert.equal(runtimeHygiene(f.context, { write: true, env: f.env }).reason, 'NON_UTF8_GITIGNORE');
  put(f.file, '# keep'); fs.chmodSync(f.file, 0o444);
  assert.equal(runtimeHygiene(f.context, { write: true, env: f.env }).reason, 'GITIGNORE_READ_ONLY');
  fs.chmodSync(f.file, 0o644); put(f.file + '.aib-lock', 'other writer');
  assert.equal(runtimeHygiene(f.context, { write: true, env: f.env }).reason, 'GITIGNORE_LOCKED');
  assert.equal(fs.readFileSync(f.file + '.aib-lock', 'utf8'), 'other writer');
  assert.equal(fs.readFileSync(f.file, 'utf8'), '# keep');
});

test('inherited Git redirection cannot change the repository selected for hygiene', t => {
  const f = fixture(t), other = fixture(t);
  const env = { ...f.env, GIT_DIR: path.join(other.root, '.git'), GIT_WORK_TREE: other.root, GIT_INDEX_FILE: path.join(other.root, 'new-index') };
  const result = runtimeHygiene(f.context, { write: true, env });
  assert.equal(result.status, 'PASS'); assert.equal(result.gitRoot, fs.realpathSync(f.root));
  assert.equal(fs.existsSync(other.file), false); assert.equal(fs.existsSync(env.GIT_INDEX_FILE), false);
});

test('a concurrent .gitignore edit is preserved and the failed attempt reports its writes', t => {
  const f = fixture(t); put(f.file, '# original\n');
  const original = fs.fsyncSync;
  fs.fsyncSync = fd => { original(fd); put(f.file, '# concurrent editor\n'); };
  try {
    const result = runtimeHygiene(f.context, { write: true, env: f.env });
    assert.equal(result.reason, 'GITIGNORE_CHANGED_CONCURRENTLY');
    assert.equal(result.changed, false); assert.equal(result.executed, true);
    assert.equal(fs.readFileSync(f.file, 'utf8'), '# concurrent editor\n');
    assert.equal(fs.readdirSync(f.root).some(name => name.includes('.aib-')), false);
  } finally { fs.fsyncSync = original; }
});

test('legacy targets map Windows and POSIX source paths to the same canonical locations', () => {
  for (const pathApi of [path.posix, path.win32]) {
    for (const source of ['.superpowers/state/CURRENT_STATE.md', pathApi.join('.superpowers', 'state', 'CURRENT_STATE.md')]) {
      assert.equal(legacyRuntimeTarget(source, pathApi), pathApi.join('.aib-runtime', 'state', 'CURRENT_STATE.md'));
    }
    const target = legacyRuntimeTarget(pathApi.join('.superpowers', 'handoff', 'nested', 'session.md'), pathApi);
    assert.equal(target, pathApi.join('.aib-runtime', 'handoff', 'legacy', 'nested', 'session.md'));
    const portable = target.split(pathApi.sep).join('/');
    assert.deepEqual(pathApi.normalize(pathApi.dirname(portable)).split(pathApi.sep), ['.aib-runtime', 'handoff', 'legacy', 'nested']);
    assert.throws(() => legacyRuntimeTarget(pathApi.join('.superpowers', 'state', 'KNOWN_FAILURES.md'), pathApi), /UNKNOWN_LEGACY_SOURCE/);
  }
});

test('legacy migration plans and copies exact state and handoff files without replacing sources or index', t => {
  const f = fixture(t);
  const oldState = path.join(f.root, '.superpowers/state/CURRENT_STATE.md');
  put(oldState, '# session\n'); put(path.join(f.root, '.superpowers/handoff/index.json'), '{"legacy":true}\n');
  put(path.join(f.root, '.superpowers/handoff/old.md'), 'handoff');
  put(path.join(f.root, '.superpowers/state/KNOWN_FAILURES.md'), 'durable');
  put(path.join(f.root, 'CURRENT_STATE.md'), 'project authority');
  f.git('add', '.'); const index = f.git('ls-files', '--stage');
  const pending = migrateLegacyRuntime(f.context, { env: f.env });
  assert.equal(pending.status, 'planned'); assert.equal(pending.executed, false);
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
  put(path.join(f.root, '.aib-runtime/handoff/index.json'), '{"handoffs":[]}\n');
  const done = migrateLegacyRuntime(f.context, { confirm: true, env: f.env });
  assert.equal(done.status, 'migrated', JSON.stringify(done)); assert.equal(done.copied.length, 3);
  assert.equal(fs.readFileSync(oldState, 'utf8'), '# session\n');
  assert.equal(fs.readFileSync(path.join(f.root, '.aib-runtime/state/CURRENT_STATE.md'), 'utf8'), '# session\n');
  assert.equal(fs.readFileSync(path.join(f.root, '.aib-runtime/handoff/index.json'), 'utf8'), '{"handoffs":[]}\n');
  assert.equal(fs.readFileSync(path.join(f.root, '.aib-runtime/handoff/legacy/index.json'), 'utf8'), '{"legacy":true}\n');
  assert.equal(f.git('ls-files', '--stage'), index);
  assert.equal(fs.readFileSync(path.join(f.root, 'CURRENT_STATE.md'), 'utf8'), 'project authority');
  const retry = migrateLegacyRuntime(f.context, { confirm: true, env: f.env });
  assert.equal(retry.status, 'current'); assert.equal(retry.changed, false);
  assert.equal(inspectLegacyRuntime(f.context, { env: f.env }).knowledge.length, 1);
});

test('migration rejects conflicting targets, symlinked ancestors and locks without replacing them', t => {
  const f = fixture(t);
  put(path.join(f.root, '.superpowers/state/CURRENT_STATE.md'), 'old');
  const target = path.join(f.root, '.aib-runtime/state/CURRENT_STATE.md'); put(target, 'new');
  const conflict = migrateLegacyRuntime(f.context, { confirm: true, env: f.env });
  assert.equal(conflict.reason, 'LEGACY_MIGRATION_CONFLICT'); assert.equal(conflict.executed, false);
  assert.equal(fs.readFileSync(target, 'utf8'), 'new'); fs.unlinkSync(target);
  const lock = path.join(f.root, '.aib-runtime/migration.lock'); put(lock, 'other');
  const locked = migrateLegacyRuntime(f.context, { confirm: true, env: f.env });
  assert.equal(locked.reason, 'RUNTIME_MIGRATION_LOCKED');
  assert.equal(fs.readFileSync(lock, 'utf8'), 'other'); fs.unlinkSync(lock);
  fs.rmSync(path.join(f.root, '.aib-runtime'), { recursive: true });
  const outside = path.join(f.directory, 'outside'); fs.mkdirSync(outside);
  fs.symlinkSync(outside, path.join(f.root, '.aib-runtime'), 'dir');
  const symlink = migrateLegacyRuntime(f.context, { confirm: true, env: f.env });
  assert.equal(symlink.reason, 'LEGACY_MIGRATION_CONFLICT');
  assert.deepEqual(fs.readdirSync(outside), []);
});

test('worktree hygiene stays local and reports main-worktree legacy state without copying it', t => {
  const f = fixture(t); put(path.join(f.root, 'README.md'), 'repo');
  f.git('add', 'README.md'); f.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '--quiet', '-m', 'fixture');
  const worktree = path.join(f.directory, 'linked worktree');
  f.git('worktree', 'add', '--quiet', '-b', 'storage-fixture', worktree);
  put(path.join(f.root, '.superpowers/state/CURRENT_STATE.md'), 'shared old state');
  const result = runtimeHygiene({ root: worktree }, { write: true, env: f.env });
  assert.equal(result.status, 'PASS'); assert.equal(result.gitRoot, fs.realpathSync(worktree));
  assert.equal(fs.existsSync(f.file), false);
  const legacy = inspectLegacyRuntime({ root: worktree }, { env: f.env });
  assert.equal(legacy.sharedWorktree.root, fs.realpathSync(f.root)); assert.equal(legacy.candidates.length, 0);
  const copied = migrateLegacyRuntime({ root: worktree }, { confirm: true, env: f.env });
  assert.equal(copied.changed, false); assert.equal(fs.existsSync(path.join(worktree, '.aib-runtime')), false);
});

test('Doctor default diagnosis repairs only Git hygiene and truthfully reports writes', t => {
  const f = fixture(t), first = runDoctor(f, ['--diagnose']);
  assert.equal(first.report.storage.gitignore.status, 'PASS', JSON.stringify(first.report.storage));
  assert.equal(first.report.readOnly, false); assert.equal(first.report.storage.gitignore.changed, true);
  assert.equal(fs.existsSync(f.file), true);
  assert.equal(fs.existsSync(f.env.AIB_RULES_FILE), false);
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
  const second = runDoctor(f, ['--diagnose']);
  assert.equal(second.report.readOnly, true); assert.equal(second.report.storage.gitignore.changed, false);
});

test('Doctor read-only, component checks and migration previews never maintain ignores', t => {
  const f = fixture(t); put(path.join(f.root, '.superpowers/state/CURRENT_STATE.md'), 'state');
  for (const args of [['--diagnose', '--read-only'], ['--component=browser', '--check'], ['--migrate-runtime']]) {
    const result = runDoctor(f, args);
    assert.equal(result.report.readOnly, true, JSON.stringify(result.report));
    assert.equal(fs.existsSync(f.file), false); assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
  }
  const done = runDoctor(f, ['--migrate-runtime', '--confirm']);
  assert.equal(done.report.readOnly, false);
  assert.equal(done.report.actions[0].status, 'migrated');
  assert.equal(fs.readFileSync(path.join(f.root, '.aib-runtime/state/CURRENT_STATE.md'), 'utf8'), 'state');
});

test('Doctor rejects contradictory read-only mutation arguments before any write', t => {
  const f = fixture(t);
  for (const args of [['--read-only', '--confirm'], ['--read-only', '--repair-rules'], ['--read-only', '--component=browser', '--install'], ['--read-only', '--migrate-runtime', '--confirm']]) {
    const result = runDoctor(f, args);
    assert.equal(result.status, 2); assert.equal(result.report.readOnly, true);
    assert.equal(fs.existsSync(f.file), false);
  }
});

test('Doctor document-only check never writes; default diagnosis inventories without moving old formal docs', t => {
  const f = fixture(t);
  const old = path.join(f.root, 'docs/superpowers/specs/login-design.md');
  put(old, '# preserved design\n');
  const check = runDoctor(f, ['--check-docs']);
  assert.equal(check.status, 0, check.stderr);
  assert.equal(check.report.readOnly, true);
  assert.equal(check.report.storage.documents.counts.legacy, 1);
  assert.equal(check.report.storage.documents.semanticStatus, 'NOT_RUN');
  assert.equal(fs.existsSync(f.file), false);
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
  const rejected = runDoctor(f, ['--check-docs', '--confirm']);
  assert.equal(rejected.status, 2);
  assert.equal(fs.existsSync(f.file), false);
  const diagnosis = runDoctor(f, ['--diagnose']);
  assert.equal(diagnosis.report.storage.documents.counts.legacy, 1);
  assert.equal(diagnosis.report.storage.documents.needsReview, true);
  assert.equal(diagnosis.report.storage.gitignore.changed, true);
  assert.equal(fs.readFileSync(old, 'utf8'), '# preserved design\n');
  assert.equal(fs.existsSync(path.join(f.root, 'docs/features/login')), false);
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
});
