import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { validateEvidenceIndex, validateEvidenceRecord } from '../../plugins/lingmiao-ai-bridge/contracts/evidence/validate-evidence.mjs';
import { validateDeliveryPackage, validateDeliveryRecord } from '../../plugins/lingmiao-ai-bridge/contracts/delivery/validate-delivery.mjs';
import { validateReviewRecord } from '../../plugins/lingmiao-ai-bridge/contracts/review/validate-review.mjs';
import { runReviewProvider, reviewProviderEnvironment } from '../../plugins/lingmiao-ai-bridge/providers/ocr/review-provider.mjs';

const plugin = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const example = JSON.parse(fs.readFileSync(path.join(plugin, 'skills/dev-review/references/review-record-example.md'), 'utf8').match(/```json\n([\s\S]*?)\n```/)[1]);
const now = new Date('2026-11-22T12:00:00Z');
const sha = '1'.repeat(40);
const evidence = () => ({ evidenceId: 'EV-1', kind: 'unit-test', commandOrUrl: 'node --test', status: 'PASS', sourceRevision: sha,
  observedAt: '2026-11-22T11:00:00Z', artifacts: ['test.log'], exitCode: 0, acceptanceRefs: ['AC-1'] });
function json(file, value) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(value)); }
function git(root, ...args) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
  const result = spawnSync('git', ['-C', root, ...args], { env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); return result.stdout.trim();
}
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-delivery-audit-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-b', 'main'); git(root, 'config', 'user.email', 'fixture@example.invalid'); git(root, 'config', 'user.name', 'Fixture');
  fs.mkdirSync(path.join(root, 'src')); fs.writeFileSync(path.join(root, 'src/a.mjs'), 'export const a = 1;\n');
  git(root, 'add', '.'); git(root, 'commit', '-m', 'base'); const base = git(root, 'rev-parse', 'HEAD');
  fs.writeFileSync(path.join(root, 'src/a.mjs'), 'export const a = 2;\n'); fs.writeFileSync(path.join(root, 'src/b.mjs'), 'export const b = 1;\n');
  git(root, 'add', '.'); git(root, 'commit', '-m', 'candidate'); const candidate = git(root, 'rev-parse', 'HEAD');
  const review = { ...structuredClone(example), reviewId: 'REV-1', scope: { mode: 'commit', commit: candidate }, sourceRevision: candidate,
    reviewableFiles: 2, reviewedFiles: 2, fileCoverage: [{ path: 'src/a.mjs', status: 'reviewed' }, { path: 'src/b.mjs', status: 'reviewed' }], excludedFiles: [] };
  const proof = { ...evidence(), sourceRevision: candidate };
  const record = { contractVersion: 'dev-ship/v1', shipRef: 'SHIP-1', featureRef: 'FEAT-1', bugRef: null, taskRefs: ['TASK-1'],
    sourceCommit: candidate, featureSpecRef: 'docs/features/spec.json', taskDagRef: 'docs/tasks/dag.json', reviewRef: 'docs/reviews/review.json', reviewId: 'REV-1', reviewResult: 'PASS', target: 'pr', status: 'PASS',
    evidenceRefs: ['docs/acceptance/evidence.json'], docsImpact: 'none', approval: 'not-required', acceptanceRefs: ['AC-1'], result: 'https://github.com/example/project/pull/1' };
  const feature = { featureRef: 'FEAT-1', title: 'Fixture feature', behavior: ['B-1: Expected behavior'], rules: ['R-1: Preserve state'], states: ['S-1: Ready'], permissions: ['P-1: Owner only'], exceptions: ['E-1: Reject invalid input'], acceptance: ['AC-1: Verify behavior'], docsImpact: 'none', contractVersion: 'dev-spec/v1' };
  const dag = { contract: 'dev-tasks/v1', contractVersion: 'dev-tasks/v1', tasksRef: 'TASKS-1', featureRef: 'FEAT-1', sourceRefs: ['docs/features/spec.json'], statusAuthority: 'Plane / Agent-OS', createdAt: '2026-11-22T10:00:00Z', tasks: [{ taskRef: 'TASK-1', result: 'Expected behavior', dependsOn: [], risk: 'low', acceptanceRef: ['AC-1'], executionMode: 'native', status: 'PASS', verification: ['node --test'], evidenceRef: ['EV-1'] }] };
  const save = () => { json(path.join(root, 'docs/features/spec.json'), feature); json(path.join(root, 'docs/tasks/dag.json'), dag); json(path.join(root, record.reviewRef), review); json(path.join(root, record.evidenceRefs[0]), proof); };
  save(); fs.writeFileSync(path.join(root, 'docs/acceptance/test.log'), '1 passing test\n');
  return { root, base, candidate, review, proof, record, feature, dag, save, check: (options = {}) => validateDeliveryPackage(record, { root, candidate, now, ...options }) };
}

test('evidence validator binds real execution observations to the candidate', () => {
  assert.deepEqual(validateEvidenceRecord(evidence(), { candidate: sha, now }), []);
  const browser = { ...evidence(), kind: 'browser', observation: 'Expected checkout confirmation rendered' }; delete browser.exitCode;
  assert.deepEqual(validateEvidenceRecord(browser, { candidate: sha, now }), []);
  for (const edit of [e => e.sourceRevision = '2'.repeat(40), e => e.exitCode = 1, e => delete e.exitCode,
    e => e.timedOut = true, e => e.signal = 'SIGTERM', e => e.observedAt = '2026-11-23T00:00:00Z', e => e.artifacts = []]) {
    const record = evidence(); edit(record); assert.ok(validateEvidenceRecord(record, { candidate: sha, now }).length);
  }
  delete browser.observation; assert.ok(validateEvidenceRecord(browser, { candidate: sha, now }).length);
});

test('evidence validator preserves blocked/skipped states and rejects malformed indexes', () => {
  const record = { ...evidence(), status: 'BLOCKED', reason: 'Browser unavailable', exitCode: null };
  assert.deepEqual(validateEvidenceRecord(record, { candidate: sha, now }), []);
  delete record.reason; assert.ok(validateEvidenceRecord(record, { candidate: sha, now }).length);
  assert.ok(validateEvidenceIndex([], { candidate: sha, now }).length);
  assert.ok(validateEvidenceIndex([evidence(), evidence()], { candidate: sha, now }).some(error => /duplicate/.test(error)));
  for (const value of [null, true, 3, 'PASS', { ...evidence(), sourceRevision: '1'.repeat(41) }]) assert.ok(validateEvidenceRecord(value, { candidate: sha, now }).length);
});

test('CI evidence rejects old heads, pending runs, missing checks and failed required checks', () => {
  const record = { ...evidence(), kind: 'ci', ci: { provider: 'github', runId: '123', headSha: sha, status: 'completed', conclusion: 'success',
    requiredChecks: ['core'], checks: [{ name: 'core', headSha: sha, status: 'completed', conclusion: 'success' }] } };
  assert.deepEqual(validateEvidenceRecord(record, { candidate: sha, now }), []);
  for (const edit of [r => r.ci.headSha = '2'.repeat(40), r => r.ci.status = 'in_progress', r => r.ci.requiredChecks = [],
    r => r.ci.checks = [], r => r.ci.checks[0].conclusion = 'failure', r => r.ci.checks[0].headSha = '2'.repeat(40),
    r => r.ci.checks.push({ ...r.ci.checks[0] })]) {
    const invalid = structuredClone(record); edit(invalid); assert.ok(validateEvidenceRecord(invalid, { candidate: sha, now }).length);
  }
});

test('delivery structural validation executes its bundled schema', () => {
  for (const value of [null, {}, { contractVersion: 'dev-ship/v1' }]) assert.ok(validateDeliveryRecord(value).length);
});

test('delivery package consumes retained Review, evidence, actual Git coverage and artifacts', t => {
  const f = fixture(t);
  assert.equal(f.check().status, 'PASS', JSON.stringify(f.check()));
  const cli = spawnSync(process.execPath, [path.join(plugin, 'contracts/delivery/validate-delivery.mjs'), '--file', path.join(f.root, 'delivery.json'), '--root', f.root, '--candidate', f.candidate], { cwd: f.root, encoding: 'utf8' });
  assert.equal(cli.status, 1, 'missing delivery input must fail closed');
  json(path.join(f.root, 'delivery.json'), f.record);
  const valid = spawnSync(process.execPath, [path.join(plugin, 'contracts/delivery/validate-delivery.mjs'), '--file', path.join(f.root, 'delivery.json'), '--root', f.root, '--candidate', f.candidate], { cwd: f.root, encoding: 'utf8' });
  assert.equal(valid.status, 0, valid.stdout); assert.equal(JSON.parse(valid.stdout).status, 'PASS');
});

test('delivery rejects self-reported PASS, stale proof and unknown candidate objects', t => {
  const f = fixture(t);
  f.review.result = 'FAIL'; f.review.disposition = 'fix-required'; f.review.next = 'dev-build'; f.save();
  assert.equal(f.check().status, 'BLOCKED');
  f.review.result = 'PASS'; f.review.disposition = 'accepted'; f.review.next = 'dev-ship'; f.proof.sourceRevision = f.base; f.save();
  assert.equal(f.check().status, 'BLOCKED');
  f.proof.sourceRevision = f.candidate; f.proof.status = 'BLOCKED'; f.proof.reason = 'CI pending'; f.save();
  assert.equal(f.check().status, 'BLOCKED');
  assert.equal(f.check({ candidate: sha }).status, 'BLOCKED');
});

test('delivery validates real changed-file inventory instead of trusting counts', t => {
  const f = fixture(t);
  f.review.reviewableFiles = 1; f.review.reviewedFiles = 1; f.review.fileCoverage.pop(); f.save();
  assert.equal(f.check().status, 'BLOCKED');
  f.review.excludedFiles = [{ path: 'src/b.mjs', reason: 'Generated fixture is independently covered' }]; f.save();
  assert.equal(f.check().status, 'PASS');
  f.review.excludedFiles[0].reason = ''; f.save(); assert.equal(f.check().status, 'BLOCKED');
});

test('delivery requires retained evidence and rejects local-only, escaping and symlink references', t => {
  const f = fixture(t);
  const original = f.record.evidenceRefs[0];
  for (const ref of ['.aib-runtime/evidence.json', '../elsewhere/evidence.json', 'https://example.invalid/evidence.json']) {
    f.record.evidenceRefs[0] = ref; assert.equal(f.check().status, 'BLOCKED');
  }
  f.record.evidenceRefs[0] = original;
  fs.unlinkSync(path.join(f.root, 'docs/acceptance/test.log')); assert.equal(f.check().status, 'BLOCKED');
  fs.writeFileSync(path.join(f.root, 'outside.log'), 'secret'); fs.symlinkSync(path.join(f.root, 'outside.log'), path.join(f.root, 'docs/acceptance/test.log'));
  assert.equal(f.check().status, 'BLOCKED');
});

test('delivery checks acceptance mapping, target result and release approval/smoke', t => {
  const f = fixture(t);
  f.record.acceptanceRefs.push('AC-2'); assert.equal(f.check().status, 'BLOCKED'); f.record.acceptanceRefs.pop();
  delete f.record.result; assert.equal(f.check().status, 'BLOCKED'); f.record.result = 'release-v1';
  f.record.target = 'release'; f.record.targetRef = 'release-v1'; assert.equal(f.check().status, 'BLOCKED');
  f.record.approval = 'granted'; f.record.approvalRecord = { approvedBy: 'owner', approvedAt: '2026-11-22T11:00:00Z', scope: 'release-v1', candidate: f.candidate, target: 'release', targetRef: 'release-v1' };
  assert.equal(f.check().status, 'BLOCKED');
  f.proof.kind = 'smoke'; f.save(); assert.equal(f.check().status, 'PASS');
  f.record.approvalRecord.candidate = f.base; assert.equal(f.check().status, 'BLOCKED');
});

test('review ledger rejects duplicates and invalid inventory arguments without throwing', () => {
  const record = { ...structuredClone(example), fileCoverage: [{ path: 'a', status: 'reviewed' }], excludedFiles: [] };
  assert.equal(validateReviewRecord(record, { candidate: sha, candidateFiles: ['a'], now }).status, 'PASS');
  record.excludedFiles.push({ path: 'a', reason: 'duplicate' });
  assert.equal(validateReviewRecord(record, { candidate: sha, candidateFiles: ['a'], now }).status, 'BLOCKED');
  assert.equal(validateReviewRecord(record, { candidate: sha, candidateFiles: {}, now }).status, 'BLOCKED');
});

function providerFixture(f) {
  const response = path.join(f.root, 'provider.json'), capture = path.join(f.root, 'provider-call.json'), binary = path.join(f.root, 'ocr-fixture');
  fs.writeFileSync(binary, `#!${process.execPath}\nconst fs=require('node:fs');fs.writeFileSync(${JSON.stringify(capture)},JSON.stringify({args:process.argv.slice(2),env:process.env}));process.stdout.write(fs.readFileSync(${JSON.stringify(response)},'utf8'));\n`, { mode: 0o755 });
  const value = { schema_version: '1', mode: 'commit', repository: f.root, commit: f.candidate, total_files: 2, reviewable_count: 2, excluded_count: 0,
    total_insertions: 2, total_deletions: 1, reviewable_files: [{ path: 'src/a.mjs', status: 'M', insertions: 1, deletions: 1 }, { path: 'src/b.mjs', status: 'A', insertions: 1, deletions: 0 }], excluded_files: [] };
  json(response, value);
  const env = { ...process.env, AIB_PROJECT_ROOT: '', AIB_OCR_BIN: binary, GITHUB_TOKEN: 'fake-test-secret', OPENAI_API_KEY: 'fake-test-key', AWS_SECRET_ACCESS_KEY: 'fake-test-aws', COOKIE: 'fake-cookie', NODE_OPTIONS: '--inspect', GIT_DIR: '/wrong-project' };
  return { value, response, capture, env, invoke: options => runReviewProvider({ mode: 'preview', root: f.root, env, commit: 'HEAD', ...options }) };
}

test('OCR delegation pins scope and removes credentials and inherited runtime overrides', t => {
  const f = fixture(t), p = providerFixture(f);
  assert.equal(p.invoke().status, 'PASS', JSON.stringify(p.invoke()));
  const captured = JSON.parse(fs.readFileSync(p.capture, 'utf8'));
  assert.ok(captured.args.includes(f.candidate)); assert.ok(!captured.args.includes('HEAD'));
  for (const key of ['GITHUB_TOKEN', 'OPENAI_API_KEY', 'AWS_SECRET_ACCESS_KEY', 'COOKIE', 'NODE_OPTIONS', 'GIT_DIR']) assert.equal(captured.env[key], undefined);
  assert.equal(captured.env.OCR_NO_UPDATE, '1');
  assert.equal(reviewProviderEnvironment({ PATH: '/bin', CUSTOM_SECRET: 'hidden' }).CUSTOM_SECRET, undefined);
});

test('OCR preview rejects wrong repository, stale scope and incomplete/duplicate files', t => {
  const f = fixture(t), p = providerFixture(f);
  for (const edit of [v => v.repository = path.dirname(f.root), v => v.commit = f.base, v => v.mode = 'workspace',
    v => v.reviewable_count = 1, v => v.reviewable_files[1].path = 'src/a.mjs', v => v.reviewable_files[0].path = '../secret',
    v => v.reviewable_files[0].insertions = -1, v => v.schema_version = '2',
    v => { v.reviewable_files.pop(); v.reviewable_count = 1; v.total_files = 1; }]) {
    const value = structuredClone(p.value); edit(value); json(p.response, value); assert.equal(p.invoke().status, 'BLOCKED');
  }
});

test('OCR rules preserve provenance and require exactly the requested safe path set', t => {
  const f = fixture(t), p = providerFixture(f);
  const rules = { schema_version: '1', groups: [{ group_id: 1, source: 'project', pattern: '*.mjs', files: ['src/a.mjs'], rule: 'Check exported behavior' }] };
  json(p.response, rules);
  assert.equal(p.invoke({ mode: 'rules', paths: ['src/a.mjs'] }).status, 'PASS');
  const captured = JSON.parse(fs.readFileSync(p.capture, 'utf8')); assert.deepEqual(captured.args.slice(-2), ['--', 'src/a.mjs']);
  for (const edit of [v => v.groups[0].files = [], v => v.groups[0].files.push('src/b.mjs'), v => v.groups[0].source = 'unknown', v => v.groups[0].rule = '']) {
    const invalid = structuredClone(rules); edit(invalid); json(p.response, invalid); assert.equal(p.invoke({ mode: 'rules', paths: ['src/a.mjs'] }).status, 'BLOCKED');
  }
  for (const options of [{ commit: undefined, to: 'HEAD' }, { mode: 'rules', paths: ['--background-file=/secret'] }, { mode: 'rules', paths: ['../secret'] }, { commit: '--help' }, { mode: 'preview', paths: ['src/a.mjs'] }]) assert.equal(p.invoke(options).status, 'BLOCKED');
});

test('remote artifact pointers remain NOT_RUN until a local observation is retained', t => {
  const f = fixture(t);
  f.proof.artifacts = ['https://ci.example.invalid/runs/1']; f.save();
  const report = f.check(); assert.equal(report.status, 'BLOCKED'); assert.equal(report.remoteArtifactStatus, 'NOT_RUN');
  f.proof.artifacts = ['https://ci.example.invalid/runs/1?token=fake-secret']; f.save();
  const invalid = f.check(); assert.equal(invalid.status, 'BLOCKED'); assert.doesNotMatch(JSON.stringify(invalid), /fake-secret/);
});

test('WAIVED delivery consumes the retained waiver and bound, unexpired delivery approval', t => {
  const f = fixture(t);
  f.record.reviewResult = 'WAIVED'; f.record.approval = 'granted'; f.record.targetRef = 'example/project#1';
  f.record.approvalRecord = { approvedBy: 'owner', approvedAt: '2026-11-22T11:00:00Z', scope: 'low-risk PR', candidate: f.candidate, target: 'pr', targetRef: f.record.targetRef };
  f.review.result = 'WAIVED'; f.review.disposition = 'waived'; f.save();
  assert.equal(f.check().status, 'BLOCKED');
  f.review.waiver = { approvedBy: 'owner', approvedAt: '2026-11-22T11:00:00Z', scope: 'current candidate', reason: 'Explicit low-risk exception' }; f.save();
  assert.equal(f.check().status, 'PASS');
  f.record.approvalRecord.targetRef = 'another/project#2'; assert.equal(f.check().status, 'BLOCKED'); f.record.approvalRecord.targetRef = f.record.targetRef;
  f.record.approvalRecord.expiresAt = '2026-11-22T11:30:00Z'; assert.equal(f.check().status, 'BLOCKED');
});

test('delivery requires and validates the full retained incremental review chain', t => {
  const f = fixture(t), previous = structuredClone(f.review);
  const initial = { ...previous, reviewId: 'REV-base', scope: { mode: 'commit', commit: f.base }, sourceRevision: f.base,
    reviewableFiles: 1, reviewedFiles: 1, fileCoverage: [{ path: 'src/a.mjs', status: 'reviewed' }] };
  f.review.scope = { mode: 'range', base: f.base, head: f.candidate };
  f.review.reviewRelation = { kind: 'incremental', previousReviewId: initial.reviewId, baseReviewId: initial.reviewId, changedSince: f.base };
  json(path.join(f.root, 'docs/reviews/base.json'), initial); f.save();
  assert.equal(f.check().status, 'BLOCKED');
  assert.equal(f.check({ previous: ['docs/reviews/base.json'] }).status, 'PASS');
  initial.fileCoverage = []; json(path.join(f.root, 'docs/reviews/base.json'), initial);
  assert.equal(f.check({ previous: ['docs/reviews/base.json'] }).status, 'BLOCKED');
});

test('malformed JSON never echoes credential-bearing input through validators', t => {
  const f = fixture(t), invalid = path.join(f.root, 'broken.json');
  fs.writeFileSync(invalid, 'secret-token-do-not-echo');
  for (const [script, flag] of [['contracts/review/validate-review.mjs', '--record'], ['contracts/evidence/validate-evidence.mjs', '--file'], ['contracts/delivery/validate-delivery.mjs', '--file']]) {
    const result = spawnSync(process.execPath, [path.join(plugin, script), flag, invalid, '--candidate', f.candidate], { cwd: f.root, encoding: 'utf8' });
    assert.equal(result.status, 1); assert.match(result.stdout, /INVALID_(?:CONTRACT_)?JSON/); assert.doesNotMatch(result.stdout + result.stderr, /secret-token-do-not-echo/);
  }
  fs.writeFileSync(path.join(f.root, f.record.reviewRef), 'secret-token-do-not-echo');
  assert.equal(f.check().status, 'BLOCKED'); assert.doesNotMatch(JSON.stringify(f.check()), /secret-token-do-not-echo/);
});

test('delivery binds real Feature/Task contracts and cannot omit their acceptance criteria', t => {
  const f = fixture(t);
  delete f.record.featureSpecRef; assert.equal(f.check().status, 'BLOCKED'); f.record.featureSpecRef = 'docs/features/spec.json';
  delete f.record.taskDagRef; assert.equal(f.check().status, 'BLOCKED'); f.record.taskDagRef = 'docs/tasks/dag.json';
  f.feature.acceptance.push('AC-2: Another required result'); f.dag.tasks[0].acceptanceRef.push('AC-2'); f.record.acceptanceRefs = []; f.save();
  assert.equal(f.check().status, 'BLOCKED', 'self-reported empty acceptance list must not bypass the Feature Spec');
  f.proof.acceptanceRefs.push('AC-2'); f.save(); assert.equal(f.check().status, 'PASS');
  f.feature.featureRef = 'OTHER'; f.save(); assert.equal(f.check().status, 'BLOCKED'); f.feature.featureRef = 'FEAT-1';
  f.dag.featureRef = 'OTHER'; f.save(); assert.equal(f.check().status, 'BLOCKED'); f.dag.featureRef = 'FEAT-1';
  f.dag.tasks[0].status = 'NOT_RUN'; f.save(); assert.equal(f.check().status, 'BLOCKED');
});

test('explicit delivery and OCR roots cannot be replaced by another worktree environment', t => {
  const f = fixture(t), other = fixture(t), p = providerFixture(f);
  p.env.AIB_PROJECT_ROOT = other.root;
  assert.equal(p.invoke().status, 'PASS');
  json(path.join(f.root, 'delivery.json'), f.record);
  const result = spawnSync(process.execPath, [path.join(plugin, 'contracts/delivery/validate-delivery.mjs'), '--file', path.join(f.root, 'delivery.json'), '--root', f.root, '--candidate', f.candidate], {
    cwd: other.root, env: { ...process.env, AIB_PROJECT_ROOT: other.root }, encoding: 'utf8'
  });
  assert.equal(result.status, 0, result.stdout);
  fs.unlinkSync(path.join(f.root, f.record.reviewRef));
  const bad = spawnSync(process.execPath, [path.join(plugin, 'contracts/delivery/validate-delivery.mjs'), '--file', path.join(f.root, 'delivery.json'), '--root', f.root, '--candidate', f.candidate], {
    cwd: other.root, env: { ...process.env, AIB_PROJECT_ROOT: other.root }, encoding: 'utf8'
  });
  assert.equal(bad.status, 1, 'another project must not supply the missing current-project Review');
});

test('OCR preserves workspace deletion/recreation inventory and pins range defaults', t => {
  const f = fixture(t), p = providerFixture(f);
  const workspace = { ...p.value, mode: 'workspace', reviewable_files: [
    { path: 'src/a.mjs', status: 'D', insertions: 0, deletions: 1 }, { path: 'src/a.mjs', status: '??', insertions: 1, deletions: 0 }
  ] };
  delete workspace.commit; json(p.response, workspace);
  assert.equal(p.invoke({ commit: undefined }).status, 'PASS');
  workspace.reviewable_files[1].status = 'D'; json(p.response, workspace);
  assert.equal(p.invoke({ commit: undefined }).status, 'BLOCKED');
  const range = { ...p.value, mode: 'range', from: f.base, to: f.candidate, merge_base: f.base };
  delete range.commit; json(p.response, range);
  assert.equal(p.invoke({ commit: undefined, from: f.base }).status, 'PASS');
  const captured = JSON.parse(fs.readFileSync(p.capture, 'utf8'));
  assert.ok(captured.args.includes('--to')); assert.ok(captured.args.includes(f.candidate));
});

test('Bug delivery consumes its own repaired Bug Record without inventing a Feature DAG', t => {
  const f = fixture(t);
  f.record.featureRef = null; f.record.bugRef = 'BUG-1'; f.record.bugRecordRef = 'docs/bugs/record.json'; f.record.taskRefs = [];
  delete f.record.taskDagRef; delete f.record.featureSpecRef;
  const red = { ...f.proof, evidenceId: 'EV-red', sourceRevision: f.base, status: 'FAIL', reason: 'Reproduced rejected request writes state', exitCode: 1 };
  const bug = { contractVersion: 'dev-debug/v1', statusAuthority: 'Plane / Agent-OS', sourceCommit: f.base, createdAt: '2026-11-22T10:00:00Z', status: 'PASS',
    bugRef: 'BUG-1', category: 'regression', severity: 'medium', symptom: 'rejected request writes state', environment: { runtime: 'Node' },
    reproductionEvidence: [red], minimalRepro: 'send an invalid request', hypotheses: ['validation after persistence'], probes: ['EV-red'], rootCause: 'validation after persistence',
    fixCommit: f.candidate, regressionEvidence: [f.proof], remainingRisk: [] };
  json(path.join(f.root, f.record.bugRecordRef), bug);
  assert.equal(f.check().status, 'PASS', JSON.stringify(f.check()));
  bug.bugRef = 'OTHER'; json(path.join(f.root, f.record.bugRecordRef), bug); assert.equal(f.check().status, 'BLOCKED'); bug.bugRef = 'BUG-1';
  bug.fixCommit = f.base; json(path.join(f.root, f.record.bugRecordRef), bug); assert.equal(f.check().status, 'BLOCKED'); bug.fixCommit = f.candidate;
  bug.regressionEvidence[0].evidenceId = 'EV-not-retained'; json(path.join(f.root, f.record.bugRecordRef), bug); assert.equal(f.check().status, 'BLOCKED');
});

test('canonical Markdown delivery is consumed directly without a duplicate task store', t => {
  const f = fixture(t), file = path.join(f.root, 'delivery.md');
  const invoke = () => spawnSync(process.execPath, [path.join(plugin, 'contracts/delivery/validate-delivery.mjs'), '--file', file, '--root', f.root, '--candidate', f.candidate], { cwd: f.root, encoding: 'utf8' });
  fs.writeFileSync(file, `# Delivery\n\n\`\`\`json\n${JSON.stringify(f.record)}\n\`\`\`\n\nRetained observations above.\n`);
  assert.equal(invoke().status, 0, invoke().stdout);
  fs.appendFileSync(file, `\n\`\`\`json\n${JSON.stringify(f.record)}\n\`\`\`\n`);
  assert.equal(invoke().status, 1);
});

test('delivery gate never promotes a structurally valid blocked outcome to PASS', t => {
  const f = fixture(t);
  assert.equal(f.check().status, 'PASS');
  f.dag.tasks[0].status = 'NOT_RUN'; f.dag.tasks[0].evidenceRef = [];
  f.proof.status = 'BLOCKED'; f.proof.reason = 'Required test unavailable'; f.proof.exitCode = null; f.save();
  for (const status of ['BLOCKED', 'NOT_RUN', 'SKIPPED', 'FAIL']) {
    f.record.status = status; f.record.notes = 'Required test has not completed';
    assert.deepEqual(validateDeliveryRecord(f.record), []);
    const report = f.check(); assert.equal(report.status, 'BLOCKED'); assert.equal(report.recordStatus, status);
  }
  json(path.join(f.root, 'delivery.json'), f.record);
  const cli = spawnSync(process.execPath, [path.join(plugin, 'contracts/delivery/validate-delivery.mjs'), '--file', path.join(f.root, 'delivery.json'), '--root', f.root, '--candidate', f.candidate], { cwd: f.root, encoding: 'utf8' });
  assert.equal(cli.status, 1); assert.equal(JSON.parse(cli.stdout).status, 'BLOCKED');
});

test('incremental Review requires real Git ancestry, not a merge-base from another branch', t => {
  const f = fixture(t);
  git(f.root, 'checkout', '-b', 'side', f.base);
  fs.writeFileSync(path.join(f.root, 'src/side.mjs'), 'export const side = true;\n');
  git(f.root, 'add', 'src/side.mjs'); git(f.root, 'commit', '-m', 'side candidate');
  const side = git(f.root, 'rev-parse', 'HEAD'); git(f.root, 'checkout', 'main');
  const initial = { ...structuredClone(f.review), reviewId: 'REV-side', sourceRevision: side,
    scope: { mode: 'commit', commit: side }, reviewableFiles: 1, reviewedFiles: 1, fileCoverage: [{ path: 'src/side.mjs', status: 'reviewed' }] };
  f.review.scope = { mode: 'range', base: side, head: f.candidate };
  f.review.reviewRelation = { kind: 'incremental', previousReviewId: initial.reviewId, baseReviewId: initial.reviewId, changedSince: side };
  json(path.join(f.root, 'docs/reviews/side.json'), initial); f.save();
  const report = f.check({ previous: ['docs/reviews/side.json'] });
  assert.equal(report.status, 'BLOCKED'); assert.match(report.errors.join(' '), /ancestor/);
  f.review.reviewRelation = { kind: 'initial' }; f.save();
  assert.equal(f.check().status, 'PASS', 'an initial three-dot review intentionally permits a divergent base');
});

test('OCR and delivery inventories preserve upstream rename-aware paths', t => {
  const f = fixture(t), p = providerFixture(f);
  git(f.root, 'mv', 'src/b.mjs', 'src/ renamed.mjs'); git(f.root, 'commit', '-m', 'rename candidate');
  const candidate = git(f.root, 'rev-parse', 'HEAD');
  p.value.commit = candidate; p.value.total_files = 1; p.value.reviewable_count = 1;
  p.value.reviewable_files = [{ path: 'src/ renamed.mjs', status: 'renamed', insertions: 0, deletions: 0 }];
  json(p.response, p.value);
  const valid = p.invoke({ commit: candidate }); assert.equal(valid.status, 'PASS', JSON.stringify(valid)); assert.equal(valid.inventoryVerification, 'PASS');
  f.record.sourceCommit = candidate; f.review.sourceRevision = candidate; f.review.scope = { mode: 'commit', commit: candidate };
  f.review.reviewableFiles = 1; f.review.reviewedFiles = 1; f.review.fileCoverage = [{ path: 'src/ renamed.mjs', status: 'reviewed' }];
  f.proof.sourceRevision = candidate; f.save(); assert.equal(f.check({ candidate }).status, 'PASS');
  p.value.reviewable_files[0].path = 'src/b.mjs'; json(p.response, p.value); assert.equal(p.invoke({ commit: candidate }).status, 'BLOCKED');
});

test('evidence CLI distinguishes a valid failure record from handoff readiness', t => {
  const f = fixture(t), file = path.join(f.root, f.record.evidenceRefs[0]);
  const run = () => spawnSync(process.execPath, [path.join(plugin, 'contracts/evidence/validate-evidence.mjs'), '--file', file, '--candidate', f.candidate], { cwd: f.root, encoding: 'utf8' });
  const valid = run(); assert.equal(valid.status, 0, valid.stdout); assert.equal(JSON.parse(valid.stdout).hostVerification, 'NOT_RUN');
  for (const status of ['FAIL', 'BLOCKED', 'NOT_RUN', 'SKIPPED']) {
    f.proof.status = status; f.proof.reason = 'Required check has not passed'; f.proof.exitCode = status === 'FAIL' ? 1 : null; f.save();
    assert.deepEqual(validateEvidenceRecord(f.proof, { candidate: f.candidate, now }), []);
    const invalid = run(); assert.equal(invalid.status, 1); assert.equal(JSON.parse(invalid.stdout).status, 'BLOCKED');
  }
});

test('a FAIL label requires actual failure observations before it can support diagnosis', () => {
  const failed = { ...evidence(), status: 'FAIL', exitCode: 1, reason: 'Regression reproduces the defect' };
  assert.deepEqual(validateEvidenceRecord(failed, { candidate: sha, now }), []);
  for (const edit of [r => r.artifacts = [], r => delete r.exitCode, r => r.exitCode = 0]) {
    const invalid = structuredClone(failed); edit(invalid); assert.ok(validateEvidenceRecord(invalid, { candidate: sha, now }).length);
  }
  const semanticFailure = { ...failed, exitCode: 0, observation: 'HTTP request completed but persisted a forbidden row' };
  assert.deepEqual(validateEvidenceRecord(semanticFailure, { candidate: sha, now }), []);
  const timedOut = { ...failed, exitCode: null, timedOut: true };
  assert.deepEqual(validateEvidenceRecord(timedOut, { candidate: sha, now }), []);
  const browser = { ...failed, kind: 'browser', observation: 'The error screen remained visible' }; delete browser.exitCode;
  assert.deepEqual(validateEvidenceRecord(browser, { candidate: sha, now }), []);
  delete browser.observation; assert.ok(validateEvidenceRecord(browser, { candidate: sha, now }).length);
});

test('duplicate JSON outcome and candidate keys cannot override the retained contract or provider scope', t => {
  const f = fixture(t), invalid = path.join(f.root, 'ambiguous.json');
  for (const [script, flag, record, duplicate] of [
    ['contracts/review/validate-review.mjs', '--record', f.review, { sourceRevision: f.base }],
    ['contracts/evidence/validate-evidence.mjs', '--file', f.proof, { status: 'BLOCKED' }],
    ['contracts/delivery/validate-delivery.mjs', '--file', f.record, { status: 'BLOCKED' }]
  ]) {
    fs.writeFileSync(invalid, JSON.stringify(duplicate).slice(0, -1) + ',' + JSON.stringify(record).slice(1));
    const result = spawnSync(process.execPath, [path.join(plugin, script), flag, invalid, '--candidate', f.candidate], { cwd: f.root, encoding: 'utf8' });
    assert.equal(result.status, 1); assert.match(result.stdout, /INVALID_CONTRACT_JSON/);
  }
  fs.writeFileSync(path.join(f.root, f.record.evidenceRefs[0]), '{"status":"BLOCKED",' + JSON.stringify(f.proof).slice(1));
  assert.equal(f.check().status, 'BLOCKED');
  const p = providerFixture(f);
  fs.writeFileSync(p.response, '{"mode":"workspace",' + JSON.stringify(p.value).slice(1));
  assert.equal(p.invoke().status, 'BLOCKED'); assert.equal(p.invoke().error, 'OCR_INVALID_JSON');
});
