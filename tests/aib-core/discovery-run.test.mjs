import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { discoveryRun } from '../../plugins/lingmiao-ai-bridge/skills/dev-discover/scripts/discovery-run.mjs';

const script = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/skills/dev-discover/scripts/discovery-run.mjs');
const now = Date.parse('2026-11-22T12:00:00Z');
function fixture(t, mode = 'run') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-discovery with spaces-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const inputs = path.join(root, 'input'); fs.mkdirSync(inputs);
  const planFile = path.join(inputs, 'plan.md'); fs.writeFileSync(planFile, '# Decision\nCompare official capabilities; stop when bounded questions are answered.\n');
  const sourceFile = path.join(inputs, 'source.txt'); fs.writeFileSync(sourceFile, 'The documented engine accepts read and write commands.\n');
  const digestFile = path.join(inputs, 'digest.md'); fs.writeFileSync(digestFile, 'The command set includes read and write. Source: section Commands.\n');
  const base = { projectRoot: root, env: {}, slug: 'engine-selection', runId: 'run-1', now };
  const call = (action, extra = {}) => discoveryRun({ ...base, action, ...extra });
  const init = (extra = {}) => call('init', { data: { mode, decision: 'Which engine supports our command set?', ...extra }, planFile });
  const directory = path.join(root, '.aib-runtime/discovery/engine-selection/run-1');
  const source = (id = 'source-1', extra = {}) => call('source', { data: { id, kind: 'external', uri: `https://example.test/${id}`, publisher: id, version: 'v1', accessedAt: '2026-11-22T11:00:00Z', publishedAt: '2026-11-20', license: 'not found', ...extra }, sourceFile, digestFile });
  const claim = (id = 'claim-1', extra = {}) => call('claim', { data: { id, text: 'The documented engine accepts read commands.', classification: 'observed', external: true, confidence: 'medium', sourceRefs: [{ id: 'source-1', location: 'section Commands' }], ...extra } });
  return { root, inputs, planFile, sourceFile, digestFile, directory, base, call, init, source, claim };
}

test('discovery evidence survives fresh CLI recovery and reports validation separately from host acceptance', (t) => {
  const f = fixture(t); f.init(); f.source(); f.claim();
  f.call('status', { data: { status: 'COMPLETE', nextAction: 'dev-blueprint with cited findings', reason: 'Agent reviewed the retained source; one claim remains explicitly unverified' } });
  const result = spawnSync(process.execPath, [script, 'resume', '--project-root', f.root, '--slug', f.base.slug, '--run-id', f.base.runId, '--json'], { encoding: 'utf8', env: { ...process.env, AIB_PROJECT_ROOT: '' } });
  assert.equal(result.status, 0, result.stdout + result.stderr); const response = JSON.parse(result.stdout);
  assert.equal(response.status, 'PASS'); assert.equal(response.validationScope, 'stored-evidence-contract');
  assert.equal(response.researchStatus, 'COMPLETE'); assert.equal(response.hostVerification, 'NOT_RUN');
  assert.deepEqual(response.claims, { verified: 0, unverified: 1, disputed: 0, overturned: 0 });
  assert.equal(fs.readFileSync(path.join(f.directory, 'sources/source-1.raw'), 'utf8'), fs.readFileSync(f.sourceFile, 'utf8'));
  assert.throws(() => f.source('source-2'), /continue/);
  f.call('continue', { data: { mode: 'refresh', scope: 'claim-1 freshness only', nextAction: 'Read the current source revision' } });
  f.source('source-2'); f.claim('claim-2', { revises: 'claim-1', sourceRefs: [{ id: 'source-2', location: 'section Commands' }] });
  const state = JSON.parse(fs.readFileSync(path.join(f.directory, 'status.json')));
  assert.equal(state.continuations[0].mode, 'refresh'); assert.equal(Object.keys(state.claims).length, 2);
  assert.equal(fs.existsSync(path.join(f.root, '.aib-runtime/checkpoint.json')), false);
});

test('discovery source snapshots are immutable, retries are idempotent and stale writers fail', (t) => {
  const f = fixture(t); f.init(); const first = f.source();
  assert.equal(f.source().revision, first.revision);
  assert.throws(() => f.call('status', { expectedRevision: 1, data: { status: 'RUNNING', reason: 'retry', nextAction: 'read' } }), { code: 'STALE_REVISION' });
  fs.writeFileSync(f.sourceFile, 'Different material');
  assert.throws(() => f.source(), { code: 'IMMUTABLE_CONFLICT' });
  assert.match(fs.readFileSync(path.join(f.directory, 'sources/source-1.raw'), 'utf8'), /documented engine/);
  f.claim(); assert.throws(() => f.claim(), { code: 'IMMUTABLE_CONFLICT' });
});

test('evidence firewall rejects unsupported observed claims and project context as external evidence', (t) => {
  const f = fixture(t); f.init();
  assert.throws(() => f.claim(), { code: 'INVALID_CLAIM' });
  assert.throws(() => f.claim('claim-1', { sourceRefs: [] }), { code: 'EVIDENCE_FIREWALL' });
  assert.throws(() => f.claim('claim-1', { sourceRefs: [{ id: 'toString', location: 'x' }] }), { code: 'INVALID_CLAIM' });
  f.source('source-1', { kind: 'project-context', uri: 'docs/project-overview.md' });
  assert.throws(() => f.claim(), { code: 'EVIDENCE_FIREWALL' });
  f.claim('hypothesis-1', { classification: 'inferred', sourceRefs: [] });
  assert.throws(() => f.claim('hypothesis-2', { confidence: 'high', classification: 'inferred', sourceRefs: [] }), { code: 'INVALID_CLAIM' });
  assert.throws(() => f.source('source-2', { version: '' }), { code: 'INVALID_INPUT' });
});

test('verification preserves claim history and requires independent publisher evidence for external verified claims', (t) => {
  const f = fixture(t); f.init(); f.source(); f.claim();
  const verification = { claimId: 'claim-1', verdict: 'verified', reviewer: 'reviewer-agent', reason: 'Compared independent primary documentation', sourceRefs: [{ id: 'source-1', location: 'section Commands' }] };
  assert.throws(() => f.call('verify', { data: verification }), { code: 'EVIDENCE_FIREWALL' });
  f.source('source-2'); verification.sourceRefs = [{ id: 'source-2', location: 'section Commands' }];
  assert.equal(f.call('verify', { data: verification }).claims.verified, 1);
  const result = f.call('verify', { data: { ...verification, verdict: 'disputed', reason: 'Later evidence conflicts' } });
  assert.equal(result.claims.disputed, 1);
  const state = JSON.parse(fs.readFileSync(path.join(f.directory, 'status.json')));
  assert.equal(state.verifications.length, 2); assert.equal(state.claims['claim-1'].confidence, 'low');
});

test('process accepts an immutable local report as attributed evidence without upgrading it to an observed external fact', (t) => {
  const f = fixture(t, 'process'); f.init();
  f.source('source-1', { kind: 'import', uri: '/provided/report.txt', publisher: 'Report author' });
  f.claim('claim-1', { classification: 'reported' });
  assert.throws(() => f.claim('claim-2'), { code: 'EVIDENCE_FIREWALL' });
  assert.equal(f.call('resume').claims.unverified, 1);
});

test('verification cannot use imported reports to promote observed external claims or reference prototype properties', (t) => {
  const f = fixture(t); f.init(); f.source(); f.claim();
  f.source('report-1', { kind: 'import', uri: '/provided/report.txt', publisher: 'Separate report author' });
  const verification = { claimId: 'claim-1', verdict: 'verified', reviewer: 'reviewer', reason: 'Checked retained report', sourceRefs: [{ id: 'report-1', location: 'page 1' }] };
  assert.throws(() => f.call('verify', { data: verification }), { code: 'EVIDENCE_FIREWALL' });
  for (const key of ['constructor', 'toString']) {
    assert.throws(() => f.call('verify', { data: { ...verification, claimId: key, verdict: 'unverified', sourceRefs: [] } }), { code: 'INVALID_VERIFICATION' });
    assert.throws(() => f.claim('new-' + key, { revises: key }), { code: 'INVALID_CLAIM' });
  }
  assert.equal(f.call('resume').claims.verified, 0);
  f.claim('reported-1', { classification: 'reported' });
  assert.equal(f.call('verify', { data: { ...verification, claimId: 'reported-1' } }).claims.verified, 1);
});

test('a verifiably exited local writer lock is reclaimed, while unknown ownership stays blocked', (t) => {
  const f = fixture(t); f.init(); const lock = path.join(f.directory, '.write.lock');
  const exited = spawnSync(process.execPath, ['-e', ''], { encoding: 'utf8' });
  assert.equal(exited.status, 0);
  fs.writeFileSync(lock, JSON.stringify({ pid: exited.pid, host: os.hostname(), token: 'exited-writer' }));
  assert.equal(f.call('resume').researchStatus, 'NOT_RUN'); assert.equal(fs.existsSync(lock), false);
  fs.writeFileSync(lock, JSON.stringify({ pid: exited.pid, host: 'another-machine', token: 'unknown-writer' }));
  assert.throws(() => f.call('resume'), { code: 'DISCOVERY_LOCKED' }); assert.equal(fs.existsSync(lock), true);
});

test('resume reconstructs interrupted projections, preserves blockers and fails closed on corrupt retained evidence', (t) => {
  const f = fixture(t); f.init(); f.source(); f.claim();
  f.call('status', { data: { status: 'BLOCKED', reason: 'Search provider unavailable', nextAction: 'Restore access, then continue research' } });
  const journal = fs.readFileSync(path.join(f.directory, 'events.jsonl'));
  fs.writeFileSync(path.join(f.directory, 'status.json'), '{partial'); fs.unlinkSync(path.join(f.directory, 'claims.jsonl'));
  assert.equal(f.call('resume').researchStatus, 'BLOCKED');
  assert.deepEqual(fs.readFileSync(path.join(f.directory, 'events.jsonl')), journal);
  assert.equal(JSON.parse(fs.readFileSync(path.join(f.directory, 'claims.jsonl'))).id, 'claim-1');
  fs.appendFileSync(path.join(f.directory, 'events.jsonl'), '{incomplete');
  assert.throws(() => f.call('resume'), { code: 'CORRUPT_RUN' });
  assert.match(fs.readFileSync(path.join(f.directory, 'events.jsonl'), 'utf8'), /\{incomplete$/);
  fs.writeFileSync(path.join(f.directory, 'events.jsonl'), journal);
  fs.writeFileSync(path.join(f.directory, 'sources/source-1.raw'), 'tampered');
  assert.throws(() => f.call('resume'), { code: 'CORRUPT_RUN' });
});

test('discovery refuses traversal, symlink escape, copied cross-project runs and live locks', (t) => {
  const f = fixture(t); f.init();
  assert.throws(() => f.call('resume', { slug: '../other' }), { code: 'INVALID_INPUT' });
  const other = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-other-project-')); t.after(() => fs.rmSync(other, { recursive: true, force: true }));
  fs.cpSync(path.join(f.root, '.aib-runtime'), path.join(other, '.aib-runtime'), { recursive: true });
  assert.throws(() => f.call('resume', { projectRoot: other }), { code: 'PROJECT_MISMATCH' });
  fs.rmSync(path.join(other, '.aib-runtime'), { recursive: true }); fs.symlinkSync(path.join(f.root, '.aib-runtime'), path.join(other, '.aib-runtime'), 'dir');
  assert.throws(() => f.call('resume', { projectRoot: other }), { code: 'UNSAFE_RUNTIME_PATH' });
  const lock = path.join(f.directory, '.write.lock'); fs.writeFileSync(lock, JSON.stringify({ pid: process.pid, host: os.hostname(), token: 'live' }));
  assert.throws(() => f.call('resume'), { code: 'DISCOVERY_LOCKED' }); assert.equal(fs.existsSync(lock), true);
  fs.unlinkSync(lock);
  fs.symlinkSync(f.sourceFile, path.join(f.directory, 'status.json.link'));
  fs.unlinkSync(path.join(f.directory, 'status.json')); fs.symlinkSync(f.sourceFile, path.join(f.directory, 'status.json'));
  assert.throws(() => f.call('resume'), { code: 'UNSAFE_RUNTIME_PATH' });
});

test('drafts can finish without invented evidence, non-draft runs cannot and freshness is computed', (t) => {
  const f = fixture(t, 'draft'); f.init();
  assert.equal(f.call('status', { data: { status: 'COMPLETE', reason: 'Research prompt written', nextAction: 'Run externally and process returned evidence' } }).researchStatus, 'COMPLETE');
  const research = fixture(t); research.init();
  assert.throws(() => research.call('status', { data: { status: 'COMPLETE', reason: 'empty', nextAction: 'handoff' } }), { code: 'INCOMPLETE_EVIDENCE' });
  research.source('source-1', { publishedAt: '2025-01-01' }); research.claim('claim-1', { freshnessDays: 30 });
  assert.deepEqual(research.call('check').staleClaimIds, ['claim-1']);
  assert.throws(() => research.call('continue', { data: { mode: 'run', scope: 'x', nextAction: 'x' } }), { code: 'INVALID_MODE' });
});

test('credential-like content and credential URLs never enter run storage or CLI diagnostics', (t) => {
  const f = fixture(t); f.init();
  assert.throws(() => f.source('source-1', { uri: 'https://example.test/doc?token=private' }), { code: 'SENSITIVE_INPUT' });
  const secret = 'sk-' + 'sensitive'.repeat(5); fs.writeFileSync(f.sourceFile, secret);
  assert.throws(() => f.source(), { code: 'SENSITIVE_INPUT' });
  assert.equal(fs.existsSync(path.join(f.directory, 'sources/source-1.raw')), false);
  const invalid = path.join(f.inputs, 'invalid.json'); fs.writeFileSync(invalid, `{\"token\":\"${secret}\",`);
  const result = spawnSync(process.execPath, [script, 'source', '--project-root', f.root, '--slug', f.base.slug, '--run-id', f.base.runId, '--data', invalid], { encoding: 'utf8', env: { ...process.env, AIB_PROJECT_ROOT: '' } });
  assert.equal(result.status, 1); assert.equal((result.stdout + result.stderr).includes(secret), false);
  const absent = spawnSync(process.execPath, [script, 'source', '--project-root', f.root, '--slug', f.base.slug, '--run-id', f.base.runId, '--data', path.join(f.inputs, secret)], { encoding: 'utf8', env: { ...process.env, AIB_PROJECT_ROOT: '' } });
  assert.equal(absent.status, 1); assert.equal((absent.stdout + absent.stderr).includes(secret), false);
});

test('codebase evidence is checked against actual pinned Git bytes and worktree roots', (t) => {
  const f = fixture(t, 'codebase');
  const git = (...args) => { const result = spawnSync('git', args, { cwd: f.root, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_COUNT: '0' } }); assert.equal(result.status, 0, result.stderr); return result.stdout.trim(); };
  git('init'); git('config', 'user.name', 'AIB Test'); git('config', 'user.email', 'test@example.invalid');
  fs.writeFileSync(path.join(f.root, 'logic.mjs'), 'export const value = 1;\n'); git('add', 'logic.mjs'); git('commit', '-m', 'fixture'); const sourceCommit = git('rev-parse', 'HEAD');
  assert.throws(() => f.init(), /sourceCommit/); f.init({ sourceCommit });
  fs.copyFileSync(path.join(f.root, 'logic.mjs'), f.sourceFile);
  f.source('source-1', { kind: 'code', uri: 'logic.mjs', sourceCommit });
  f.claim('claim-1', { external: false });
  fs.appendFileSync(f.sourceFile, '// uncommitted\n');
  assert.throws(() => f.source('source-2', { kind: 'code', uri: 'logic.mjs', sourceCommit }), { code: 'COMMIT_MISMATCH' });
  const nested = path.join(f.root, 'nested'); fs.mkdirSync(nested);
  assert.equal(f.call('resume', { cwd: nested, projectRoot: undefined }).directory, f.directory);
});
