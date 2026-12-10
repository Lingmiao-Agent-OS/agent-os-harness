import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateDocumentPlan, inspectDocumentProgress } from '../../plugins/lingmiao-ai-bridge/scripts/lib/document-migration.mjs';
import { parseOptions } from '../../plugins/lingmiao-ai-bridge/scripts/doctor.mjs';

const hash = text => createHash('sha256').update(text).digest('hex');
const old = 'docs/superpowers/specs/login.md';
const target = 'docs/features/login/discovery.md';
const original = '# Original design\n';
const reference = 'Read docs/superpowers/specs/login.md\n';
const updated = 'Read docs/features/login/discovery.md\n';
function fixture(t, { ignore = true } = {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-doc-plan-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'project');
  fs.mkdirSync(root);
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  const git = (...args) => {
    const result = spawnSync('git', ['-C', root, ...args], { env, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  const put = (relative, text) => {
    const file = path.join(root, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };
  git('init', '-q');
  git('config', 'user.name', 'fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'core.autocrlf', 'false');
  if (ignore) put('.gitignore', '/.aib-runtime/\n');
  put(old, original); put('README.md', reference); put('unrelated.txt', 'baseline');
  git('add', '.'); git('commit', '-qm', 'baseline');
  const plan = { schemaVersion: 1, projectRoot: root, revision: git('rev-parse', 'HEAD'), changes: [
    { path: old, before: hash(original), after: null },
    { path: target, before: null, after: hash(original) },
    { path: 'README.md', before: hash(reference), after: hash(updated) },
  ] };
  const check = (value = plan, options = {}) => validateDocumentPlan({ root }, typeof value === 'string' ? value : JSON.stringify(value), { env, ...options });
  const approve = () => {
    const preview = check();
    return check(plan, { confirm: true, approval: preview.approvalToken });
  };
  const progress = (token, options = {}) => inspectDocumentProgress({ root }, token, { env, ...options });
  const move = () => { fs.mkdirSync(path.dirname(path.join(root, target)), { recursive: true }); git('mv', old, target); };
  return { directory, root, env, git, put, plan, check, approve, progress, move };
}

test('preview is read-only, confirmation binds exact plan and receipt is idempotent', t => {
  const f = fixture(t);
  const before = f.git('status', '--porcelain');
  const first = f.check();
  assert.equal(first.status, 'PASS');
  assert.match(first.approvalToken, /^[a-f0-9]{64}$/);
  assert.equal(first.readOnly, true);
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
  assert.equal(f.git('status', '--porcelain'), before);
  const wrong = structuredClone(f.plan);
  wrong.changes[2].after = hash('different planned content');
  assert.throws(() => f.check(wrong, { confirm: true, approval: first.approvalToken }), /APPROVED_PLAN_CHANGED/);
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
  const approved = f.check(f.plan, { confirm: true, approval: first.approvalToken });
  assert.equal(approved.recorded, true);
  assert.equal(approved.execution, 'NOT_RUN');
  assert.equal(approved.readOnly, false);
  assert.equal(f.git('status', '--porcelain'), before);
  assert.equal(fs.readFileSync(path.join(f.root, old), 'utf8'), original);
  assert.equal(fs.existsSync(path.join(f.root, target)), false);
  const repeat = f.check(f.plan, { confirm: true, approval: first.approvalToken });
  assert.equal(repeat.readOnly, true);
  assert.equal(repeat.recorded, false);
  assert.equal(repeat.receipt, approved.receipt);
  assert.equal(f.progress(first.approvalToken).status, 'NOT_RUN');
});

test('Git mv plus reference editing is observed in stages; rollback guidance never writes formal files', t => {
  const f = fixture(t);
  const approved = f.approve();
  const token = approved.approvalToken;
  f.move();
  const partial = f.progress(token, { record: true });
  assert.equal(partial.status, 'NOT_RUN');
  assert.deepEqual(partial.changes.map(x => x.state), ['applied', 'applied', 'pending']);
  assert.ok(fs.existsSync(partial.receipt));
  assert.equal(partial.rollbackAutomatic, false);
  f.put('README.md', updated);
  f.git('add', 'README.md');
  f.put('unrelated.txt', 'user edit');
  const status = f.git('status', '--porcelain');
  const done = f.progress(token);
  assert.equal(done.status, 'PASS');
  assert.equal(done.semanticVerification, 'NOT_RUN');
  assert.deepEqual(done.changes.map(x => x.state), ['applied', 'applied', 'applied']);
  assert.equal(f.git('status', '--porcelain'), status);
  assert.equal(fs.readFileSync(path.join(f.root, 'unrelated.txt'), 'utf8'), 'user edit');
  f.put(target, 'later user edit');
  const blocked = f.progress(token, { record: true });
  assert.equal(blocked.status, 'BLOCKED');
  assert.equal(blocked.changes[1].rollback, 'stop-and-review');
  assert.equal(fs.readFileSync(path.join(f.root, target), 'utf8'), 'later user edit');
  // Staged content different from both expected content and baseline is unsafe
  // even when the worktree is edited back to the approved bytes.
  f.git('add', target);
  f.put(target, original);
  assert.equal(f.progress(token).changes[1].state, 'unexpected');
});

test('related edits and collisions block; unrelated staged edits are preserved', t => {
  const f = fixture(t);
  f.put('unrelated.txt', 'unrelated work');
  f.git('add', 'unrelated.txt');
  assert.equal(f.check().status, 'PASS');
  const preview = f.check();
  f.put('README.md', 'user-owned edit');
  assert.equal(f.check(f.plan, { confirm: true, approval: preview.approvalToken }).status, 'BLOCKED');
  f.git('restore', 'README.md');
  f.put(target, 'existing target');
  assert.ok(f.check().issues.some(x => x.path === target && x.reason === 'SOURCE_OR_TARGET_CHANGED'));
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
  assert.equal(f.git('status', '--porcelain').includes('M  unrelated.txt'), true);
});

test('strict JSON, unsafe paths, aliases and duplicate targets fail closed', t => {
  const f = fixture(t);
  const duplicate = JSON.stringify(f.plan).replace('"schemaVersion":1', '"schemaVersion":1,"schemaVersion":1');
  assert.throws(() => f.check(duplicate), /INVALID_PLAN_JSON/);
  assert.throws(() => f.check({ ...f.plan, extra: true }), /INVALID_PLAN_SHAPE/);
  for (const candidate of ['../outside.md', '/tmp/a.md', 'docs/../a.md', 'docs/.git/a', 'docs/a:stream', '.aib-runtime/receipt.md', 'docs/CON.md']) {
    const plan = structuredClone(f.plan); plan.changes[1].path = candidate;
    assert.throws(() => f.check(plan), /UNSAFE_PLAN_PATH/);
  }
  for (const candidate of [old, old.toUpperCase(), 'docs/superpowers/specs/login.md/child']) {
    const plan = structuredClone(f.plan); plan.changes[1].path = candidate;
    assert.throws(() => f.check(plan), /OVERLAPPING_PLAN_PATHS/);
  }
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
});

test('symlink ancestors and assume-unchanged index entries are rejected', t => {
  const f = fixture(t);
  f.git('update-index', '--assume-unchanged', old);
  assert.throws(() => f.check(), /UNSAFE_GIT_INDEX_ENTRY/);
  f.git('update-index', '--no-assume-unchanged', old);
  if (process.platform === 'win32') return;
  const outside = path.join(f.directory, 'outside');
  fs.mkdirSync(outside);
  fs.symlinkSync(outside, path.join(f.root, 'docs', 'features'), 'dir');
  assert.throws(() => f.check(), /SYMLINK_PLAN_PATH/);
  assert.deepEqual(fs.readdirSync(outside), []);
});

test('unignored receipts and ignored target files block without fixing ignores', t => {
  const f = fixture(t, { ignore: false });
  const preview = f.check();
  assert.equal(preview.status, 'PASS');
  assert.throws(() => f.check(f.plan, { confirm: true, approval: preview.approvalToken }), /RECEIPT_NOT_IGNORED_RUN_DOCTOR/);
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
  f.put('.gitignore', 'docs/features/\n');
  assert.ok(f.check().issues.some(x => x.reason === 'IGNORED_TARGET'));
});

test('receipt cannot be used in another checkout or after branch or revision changes', t => {
  const f = fixture(t), token = f.approve().approvalToken;
  const branch = f.git('symbolic-ref', '--short', 'HEAD');
  f.git('checkout', '-qb', 'same-head');
  assert.throws(() => f.progress(token), /RECEIPT_BINDING_CHANGED/);
  f.git('checkout', '-q', branch);
  assert.equal(f.progress(token).status, 'NOT_RUN');
  f.git('commit', '--allow-empty', '-qm', 'new head');
  assert.throws(() => f.progress(token), /RECEIPT_BINDING_CHANGED/);
  assert.throws(() => f.check(), /PLAN_PROJECT_OR_REVISION_CHANGED/);
  const plain = path.join(f.directory, 'plain');
  fs.mkdirSync(plain);
  assert.throws(() => validateDocumentPlan({ root: plain }, JSON.stringify(f.plan), { env: f.env }), /GIT_WORKTREE_REQUIRED/);
});

test('explicit nested project and linked worktree are isolated', t => {
  const f = fixture(t);
  f.put('apps/client/docs/a.md', 'a');
  f.put('apps/client/.gitignore', '/.aib-runtime/\n');
  f.git('add', '.'); f.git('commit', '-qm', 'nested');
  const root = path.join(f.root, 'apps', 'client');
  const plan = { schemaVersion: 1, projectRoot: root, revision: f.git('rev-parse', 'HEAD'), changes: [
    { path: 'docs/a.md', before: hash('a'), after: hash('b') },
  ] };
  const preview = validateDocumentPlan({ root }, JSON.stringify(plan), { env: f.env });
  assert.equal(preview.status, 'PASS');
  const approval = validateDocumentPlan({ root }, JSON.stringify(plan), { env: f.env, confirm: true, approval: preview.approvalToken });
  assert.equal(approval.recorded, true);
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
  const other = path.join(f.directory, 'linked');
  f.git('worktree', 'add', '-qb', 'linked-fixture', other);
  assert.throws(() => validateDocumentPlan({ root: other }, JSON.stringify(plan), { env: f.env }), /PLAN_PROJECT_OR_REVISION_CHANGED/);
  assert.throws(() => inspectDocumentProgress({ root: other }, preview.approvalToken, { env: f.env }), /MISSING_OR_INVALID_RECEIPT/);
});

test('Doctor migration actions are explicit and incompatible with other operations', () => {
  const token = 'a'.repeat(64);
  assert.equal(parseOptions(['--doc-plan', '--read-only', '--json']).action, 'doc-plan');
  assert.equal(parseOptions(['--doc-plan', '--confirm', '--approval', token]).approval, token);
  assert.equal(parseOptions(['--doc-progress=' + token, '--confirm']).action, 'doc-progress');
  for (const args of [['--doc-plan', '--confirm'], ['--doc-plan', '--approval', token],
    ['--doc-plan', '--probe'], ['--doc-plan', '--confirm', '--approval', token, '--read-only'],
    ['--doc-progress=' + token, '--diagnose'], ['--doc-progress=../bad'], ['--doc-progress=' + token, '--confirm', '--read-only']]) {
    assert.throws(() => parseOptions(args));
  }
});

test('Doctor CLI preview, approval and progress use only the receipt scope', t => {
  const f = fixture(t);
  const plugin = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../plugins/lingmiao-ai-bridge');
  const home = path.join(f.directory, 'home');
  fs.mkdirSync(home);
  const env = { ...f.env, HOME: home, AIB_PROJECT_ROOT: f.root, AIB_HOST: 'claude',
    CLAUDE_CONFIG_DIR: path.join(home, '.claude'), CODEX_HOME: '', AIB_DATA_DIR: path.join(f.directory, 'private'),
    CLAUDE_PLUGIN_ROOT: plugin, AIB_RULES_FILE: path.join(home, '.claude', 'CLAUDE.md'), IMAGE_MCP_KEY: '' };
  const doctor = (args, plan) => {
    const r = spawnSync(process.execPath, [path.join(plugin, 'scripts/doctor.mjs'), ...args, '--json'],
      { cwd: f.root, env, input: plan && JSON.stringify(plan), encoding: 'utf8', timeout: 20000 });
    assert.equal(r.signal, null, r.stderr);
    return { exit: r.status, report: JSON.parse(r.stdout) };
  };
  const before = f.git('status', '--porcelain');
  const preview = doctor(['--doc-plan'], f.plan);
  assert.equal(preview.exit, 0, JSON.stringify(preview.report));
  assert.equal(preview.report.readOnly, true);
  const token = preview.report.storage.documentMigration.approvalToken;
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
  const rejected = doctor(['--doc-plan', '--confirm'], f.plan);
  assert.equal(rejected.exit, 2);
  const approved = doctor(['--doc-plan', '--confirm', '--approval=' + token], f.plan);
  assert.equal(approved.exit, 0, JSON.stringify(approved.report));
  assert.equal(approved.report.storage.documentMigration.recorded, true);
  assert.equal(f.git('status', '--porcelain'), before);
  const progress = doctor(['--doc-progress=' + token]);
  assert.equal(progress.exit, 0, JSON.stringify(progress.report));
  assert.equal(progress.report.verificationStatus, 'NOT_RUN');
  assert.equal(progress.report.readOnly, true);
  assert.equal(fs.existsSync(path.join(f.root, target)), false);
  assert.equal(fs.existsSync(env.AIB_RULES_FILE), false);
});
