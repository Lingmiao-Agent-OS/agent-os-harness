import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { inspectFormalDocuments } from '../../plugins/lingmiao-ai-bridge/scripts/lib/formal-documents.mjs';
import { parseOptions } from '../../plugins/lingmiao-ai-bridge/scripts/doctor.mjs';
import { resolveProjectRoot } from '../../plugins/lingmiao-ai-bridge/scripts/lib/project-storage.mjs';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-formal-docs-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const put = (relative, content) => {
    const file = path.join(root, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  };
  const scan = () => inspectFormalDocuments({ root });
  return { root, put, scan };
}

test('recognizes legacy candidates without inventing authority or changing documents', t => {
  const f = fixture(t);
  const originals = {
    'docs/superpowers/specs/login-design.md': '# brainstorming design\n- [x] old idea',
    'docs/superpowers/plans/login-plan.md': '# old implementation plan\n- [x] task',
    '_bmad-output/planning-artifacts/prd.md': '# PRD',
    'openspec/changes/archive/change/proposal.md': '# historical change',
    'docs/specs/custom.md': '# project-specific spec',
    'docs/plans/team.md': '# team plan',
  };
  for (const [file, contents] of Object.entries(originals)) f.put(file, contents);
  const result = f.scan();
  assert.equal(result.status, 'PASS');
  assert.equal(result.semanticStatus, 'NOT_RUN');
  assert.equal(result.automaticMigration, false);
  assert.equal(result.needsReview, true);
  assert.equal(result.counts.legacy, 4);
  assert.equal(result.counts.conventionCandidates, 2);
  assert.deepEqual(new Set(result.files.filter(x => x.framework).map(x => x.framework)), new Set(['superpowers', 'bmad', 'openspec']));
  assert.equal(result.files.find(x => x.path.endsWith('login-design.md')).hint, 'design-or-spec');
  assert.equal(result.files.find(x => x.path.endsWith('login-plan.md')).hint, 'plan-or-history');
  assert.ok(result.files.every(x => /^[a-f0-9]{64}$/.test(x.sha256)));
  assert.equal(result.snapshot, f.scan().snapshot);
  for (const [file, contents] of Object.entries(originals)) assert.equal(fs.readFileSync(path.join(f.root, file), 'utf8'), contents);
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime')), false);
  assert.equal(fs.existsSync(path.join(f.root, '.gitignore')), false);
  f.put('docs/specs/custom.md', '# changed');
  assert.notEqual(f.scan().snapshot, result.snapshot);
});

test('reports possible split and duplicate authority without marking custom layout invalid', t => {
  const f = fixture(t);
  const spec = '---\nfeatureRef: FEAT-42\ncontractVersion: dev-spec/v1\n---\n# feature';
  f.put('docs/features/login/feature-spec.md', spec);
  f.put('docs/tasks/login/tasks.md', '---\nfeatureRef: FEAT-42\ncontractVersion: dev-tasks/v1\n---\n# tasks');
  f.put('docs/custom/login/feature-spec.md', spec);
  f.put('docs/features/checkout/feature-spec.md', '---\nfeatureRef: FEAT-43\n---\n# checkout');
  f.put('docs/features/checkout/tasks.md', '---\nfeatureRef: FEAT-43\n---\n# tasks');
  const r = f.scan();
  assert.equal(r.status, 'PASS');
  assert.ok(r.findings.some(x => x.kind === 'possible-split-feature' && x.slug === 'login'));
  assert.ok(r.findings.some(x => x.kind === 'possible-duplicate-authority' && x.identity === 'FEAT-42:feature-spec.md'));
  assert.ok(!r.findings.some(x => x.slug === 'checkout'));
  assert.equal(r.files.find(x => x.path === 'docs/features/login/feature-spec.md').featureRef, 'FEAT-42');
});

test('only inspects simple relative Markdown links; never probes the network or examples', t => {
  const f = fixture(t);
  f.put('README.md', [
    '[good](docs/feature.md#section)', '[missing](docs/missing.md?token=PRIVATE)',
    '[outside](../external.md)', '[external](https://example.com/secret)',
    '\x60[inline](not-real.md)\x60', '\x60\x60\x60md', '[example](not-real.md)', '\x60\x60\x60',
  ].join('\n'));
  f.put('docs/feature.md', '# section');
  const r = f.scan();
  assert.deepEqual(r.findings.map(x => x.kind), ['possible-broken-link', 'out-of-scope-link']);
  assert.equal(r.findings[0].target, 'docs/missing.md');
  assert.ok(!JSON.stringify(r).includes('PRIVATE'));
});

test('skips runtime directories and rejects symlink traversal without reading external data', t => {
  const f = fixture(t);
  f.put('.aib-runtime/discovery/draft.md', '# not formal');
  f.put('.lingmiao/log.md', '# local');
  f.put('outside/private.md', '# private');
  f.put('docs/a.md', '# doc');
  try { fs.symlinkSync(path.join(f.root, 'outside'), path.join(f.root, 'docs', 'external'), 'dir'); }
  catch (error) { if (['EPERM', 'EACCES'].includes(error.code)) return t.skip('symlink unavailable'); throw error; }
  const r = f.scan();
  assert.equal(r.status, 'BLOCKED');
  assert.deepEqual(r.files.map(x => x.path), ['docs/a.md']);
  assert.ok(r.problems.some(x => x.path === 'docs/external' && x.reason === 'SYMLINK'));
});

test('reports incomplete oversized and non-UTF8 files without treating scan as complete', t => {
  const f = fixture(t);
  f.put('docs/huge.md', 'a'.repeat(512 * 1024 + 1));
  f.put('docs/invalid.md', Buffer.from([0xff, 0xff]));
  const r = f.scan();
  assert.equal(r.status, 'BLOCKED');
  assert.equal(r.needsReview, true);
  assert.ok(r.problems.some(x => x.reason === 'FILE_TOO_LARGE'));
  assert.ok(r.problems.some(x => x.reason === 'UNREADABLE_OR_CHANGED'));
});

test('explicit project root does not scan a sibling project', t => {
  const f = fixture(t);
  f.put('apps/one/docs/superpowers/specs/a.md', '# one');
  f.put('apps/two/docs/superpowers/specs/b.md', '# two');
  const root = resolveProjectRoot({ cwd: f.root, env: { AIB_PROJECT_ROOT: 'apps/one' } });
  const r = inspectFormalDocuments({ root });
  assert.equal(r.projectRoot, path.join(f.root, 'apps/one'));
  assert.deepEqual(r.files.map(x => x.path), ['docs/superpowers/specs/a.md']);
});

test('check-docs is a separate read-only Doctor operation and refuses write/probe options', () => {
  assert.equal(parseOptions(['--check-docs', '--json']).action, 'check-docs');
  assert.equal(parseOptions(['--check-docs', '--read-only']).readOnly, true);
  for (const args of [['--check-docs', '--confirm'], ['--check-docs', '--probe'], ['--check-docs', '--component=browser'], ['--check-docs', '--diagnose']]) {
    assert.throws(() => parseOptions(args));
  }
});

test('Git worktree HEAD binds the inventory and scan leaves staged/unstaged status unchanged', t => {
  const f = fixture(t);
  const git = (...args) => {
    const r = spawnSync('git', ['-C', f.root, ...args], { encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git('init');
  git('config', 'user.name', 'fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  f.put('docs/features/a/feature-spec.md', '# old');
  git('add', '.');
  git('commit', '-m', 'fixture');
  f.put('docs/features/a/feature-spec.md', '# dirty');
  const before = git('status', '--porcelain');
  const r = f.scan();
  assert.equal(r.revision, git('rev-parse', 'HEAD'));
  assert.equal(git('status', '--porcelain'), before);
  assert.equal(fs.readFileSync(path.join(f.root, 'docs/features/a/feature-spec.md'), 'utf8'), '# dirty');
});
