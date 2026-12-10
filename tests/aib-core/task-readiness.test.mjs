import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { extractTaskDag, taskFrontier, validateTaskDag } from '../../plugins/lingmiao-ai-bridge/contracts/task/validate-task-dag.mjs';

const cli = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/contracts/task/validate-task-dag.mjs');
const makeTask = (taskRef, dependsOn = []) => ({ taskRef, result: `Observable result for ${taskRef}`, dependsOn, risk: 'medium', acceptanceRef: ['AC-1'], executionMode: 'native', status: 'NOT_RUN', verification: ['node --test behavior.test.mjs'] });
const makeDag = () => ({ contract: 'dev-tasks/v1', contractVersion: 'dev-tasks/v1', tasksRef: 'TASKS-1', featureRef: 'FEAT-1', sourceRefs: ['docs/features/one/feature-spec.md@revision'], statusAuthority: 'Plane / Agent-OS', createdAt: '2026-11-22T00:00:00Z', tasks: [makeTask('T-1'), makeTask('T-2', ['T-1'])] });
const markdown = dag => `# Tasks\n<!-- AIB_TASK_DAG_START -->\n\`\`\`json\n${JSON.stringify(dag)}\n\`\`\`\n<!-- AIB_TASK_DAG_END -->\n`;
const complete = task => Object.assign(task, { status: 'PASS', evidenceRef: ['docs/acceptance/test.json'] });

test('Task DAG parses its one Markdown projection and rejects duplicate or ambiguous authorities', () => {
  const dag = makeDag();
  assert.deepEqual(extractTaskDag(markdown(dag)), dag);
  assert.deepEqual(extractTaskDag(JSON.stringify(dag)), dag);
  assert.throws(() => extractTaskDag(markdown(dag) + markdown(dag)), /AMBIGUOUS/);
  assert.throws(() => extractTaskDag(markdown(dag).replace('<!-- AIB_TASK_DAG_END -->', '')), /AMBIGUOUS/);
  assert.throws(() => extractTaskDag('<!-- AIB_TASK_DAG_END -->\n' + markdown(dag)), /AMBIGUOUS/);
  assert.throws(() => extractTaskDag('# no contract'), /MISSING/);
});

test('Task DAG rejects blank and duplicate evidence instead of accepting a placeholder PASS', () => {
  const dag = makeDag();
  complete(dag.tasks[0]);
  assert.deepEqual(validateTaskDag(dag), []);
  dag.tasks[0].evidenceRef = ['   '];
  assert.ok(validateTaskDag(dag).some(error => /evidenceRef/.test(error)));
  dag.tasks[0].evidenceRef = ['same.json', 'same.json'];
  assert.ok(validateTaskDag(dag).some(error => /duplicate/.test(error)));
  dag.tasks[0].evidenceRef = ['valid.json'];
  dag.tasks[0].verification = [];
  assert.ok(validateTaskDag(dag).some(error => /verification commands/.test(error)));
});

test('Task DAG rejects duplicate JSON fields, Unicode aliases and excessive nesting before interpreting status', () => {
  const dag = makeDag(), canonical = JSON.stringify(dag);
  const invalid = [
    canonical.replace('"status":"NOT_RUN"', '"status":"FAIL","status":"PASS"'),
    canonical.replace('"featureRef":"FEAT-1"', '"featureRef":"OTHER","featureRef":"FEAT-1"'),
    canonical.replace('"status":"NOT_RUN"', '"st\\u0061tus":"FAIL","status":"PASS"'),
    '{"nested":' + '['.repeat(66) + '0' + ']'.repeat(66) + '}',
    '{"large":"' + 'x'.repeat(4 * 1024 * 1024) + '"}',
  ];
  for (const input of invalid) {
    assert.throws(() => extractTaskDag(input), /^Error: TASK_DAG_JSON_INVALID$/);
    assert.throws(() => extractTaskDag(markdown(dag).replace(canonical, input)), /^Error: TASK_DAG_JSON_INVALID$/);
  }
  assert.deepEqual(extractTaskDag(canonical), dag);
});

test('A completed dependent cannot bypass pending, failed, blocked, or skipped prerequisites', () => {
  const dag = makeDag();
  complete(dag.tasks[1]);
  for (const status of ['NOT_RUN', 'FAIL', 'BLOCKED', 'SKIPPED']) {
    Object.assign(dag.tasks[0], { status, notes: 'explicit reason' });
    assert.ok(validateTaskDag(dag).some(error => /completed dependency T-1/.test(error)), status);
  }
  complete(dag.tasks[0]);
  assert.deepEqual(validateTaskDag(dag), []);
});

test('Read-only frontier resumes from completed dependencies without clearing explicit blockers', () => {
  const dag = makeDag();
  const original = structuredClone(dag);
  assert.deepEqual(taskFrontier(dag).ready, ['T-1']);
  assert.deepEqual(dag, original);
  complete(dag.tasks[0]);
  assert.deepEqual(taskFrontier(dag).ready, ['T-2']);
  Object.assign(dag.tasks[1], { status: 'BLOCKED', notes: 'waiting for approved migration' });
  assert.deepEqual(taskFrontier(dag).ready, []);
  assert.equal(taskFrontier(dag).readinessStatus, 'BLOCKED');
  assert.match(taskFrontier(dag).blocked[0].reason, /approved migration/);
  assert.equal(taskFrontier(dag).trackerVerification, 'NOT_RUN');
});

test('Frontier separates failed, skipped and human-gated work and closes only an entirely completed DAG', () => {
  const dag = makeDag();
  complete(dag.tasks[0]);
  dag.tasks[1].executionMode = 'human-gated';
  assert.deepEqual(taskFrontier(dag).gated, ['T-2']);
  assert.deepEqual(taskFrontier(dag).ready, []);
  for (const [status, field] of [['FAIL', 'failed'], ['SKIPPED', 'skipped']]) {
    Object.assign(dag.tasks[1], { status, notes: 'requires coordinator action' });
    assert.deepEqual(taskFrontier(dag)[field], ['T-2']);
    assert.equal(taskFrontier(dag).nextRoute, 'dev-build');
  }
  complete(dag.tasks[1]);
  assert.equal(taskFrontier(dag).nextRoute, 'dev-verify');
  assert.equal(taskFrontier(dag).readinessStatus, 'PASS');
});

test('Feature coverage rejects unknown, missing, duplicate and cross-Feature references', () => {
  const dag = makeDag();
  const feature = { featureRef: 'FEAT-1', acceptance: ['AC-1: first behavior', 'AC-2: rejected input'] };
  assert.ok(validateTaskDag(dag, { feature }).some(error => /uncovered.*AC-2/.test(error)));
  dag.tasks[1].acceptanceRef = ['AC-2'];
  assert.deepEqual(validateTaskDag(dag, { feature }), []);
  assert.ok(validateTaskDag(dag, { feature: { ...feature, featureRef: 'FEAT-other' } }).some(error => /does not belong/.test(error)));
  dag.tasks[1].acceptanceRef = ['AC-9'];
  assert.ok(validateTaskDag(dag, { feature }).some(error => /unknown.*AC-9/.test(error)));
  assert.ok(validateTaskDag(dag, { feature, acceptanceRefs: ['AC-1', 'AC-1'] }).some(error => /duplicate acceptance/.test(error)));
  assert.ok(validateTaskDag(dag, { feature: { ...feature, acceptance: ['missing stable reference'] } }).some(error => /stable AC/.test(error)));
});

test('Task contracts reject untraceable sources, malformed time, duplicate edges and invalid input', () => {
  const dag = makeDag();
  dag.sourceRefs = [];
  assert.ok(validateTaskDag(dag).some(error => /sourceRefs/.test(error)));
  dag.sourceRefs = ['source'];
  dag.createdAt = 'yesterday';
  assert.ok(validateTaskDag(dag).some(error => /timestamp/.test(error)));
  dag.createdAt = '2026-11-22T00:00:00Z';
  dag.tasks[1].dependsOn = ['T-1', 'T-1'];
  assert.ok(validateTaskDag(dag).some(error => /duplicate/.test(error)));
  assert.equal(taskFrontier(null).status, 'BLOCKED');
  assert.deepEqual(taskFrontier(null).ready, []);
});

test('Installed Task CLI computes readiness without writing a checkpoint or changing the DAG', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-task-frontier-'));
  try {
    const file = path.join(root, 'tasks.md');
    const source = markdown(makeDag());
    fs.writeFileSync(file, source);
    const result = spawnSync(process.execPath, [cli, '--file', file, '--frontier'], { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const parsed = JSON.parse(result.stdout);
    assert.equal(parsed.validationScope, 'machine-contract');
    assert.deepEqual(parsed.frontier.ready, ['T-1']);
    assert.equal(parsed.frontier.readOnly, true);
    assert.equal(parsed.acceptanceCoverage, 'NOT_RUN');
    assert.equal(fs.readFileSync(file, 'utf8'), source);
    assert.deepEqual(fs.readdirSync(root), ['tasks.md']);
    fs.appendFileSync(file, source);
    const invalid = spawnSync(process.execPath, [cli, '--file', file, '--frontier'], { cwd: root, encoding: 'utf8' });
    assert.equal(invalid.status, 1);
    assert.equal(JSON.parse(invalid.stdout).status, 'BLOCKED');
    fs.writeFileSync(file, '{"token":"secret-fixture-credential", bad}');
    const malformed = spawnSync(process.execPath, [cli, '--file', file], { cwd: root, encoding: 'utf8' });
    assert.equal(malformed.status, 1);
    assert.match(malformed.stdout, /TASK_DAG_JSON_INVALID/);
    assert.doesNotMatch(malformed.stdout + malformed.stderr, /secret-fixture-credential/);
    fs.writeFileSync(file, '{"status":"secret-fixture-credential","status":"PASS"}');
    const duplicate = spawnSync(process.execPath, [cli, '--file', file], { cwd: root, encoding: 'utf8' });
    assert.equal(duplicate.status, 1);
    assert.match(duplicate.stdout, /TASK_DAG_JSON_INVALID/);
    assert.doesNotMatch(duplicate.stdout + duplicate.stderr, /secret-fixture-credential/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('Installed Task CLI verifies Feature identity and complete acceptance coverage before proposing a frontier', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-task-feature-'));
  try {
    const tasksFile = path.join(root, 'tasks.md'), featureFile = path.join(root, 'feature.json');
    const feature = { contractVersion: 'dev-spec/v1', featureRef: 'FEAT-1', title: 'Save entry', behavior: ['B-1: persist a valid entry'], rules: ['R-1: refuse empty values'], states: ['S-1: initial to saved'], permissions: ['P-1: user owns the entry'], exceptions: ['E-1: invalid input rejected'], acceptance: ['AC-1: a valid entry is saved'], docsImpact: 'none' };
    fs.writeFileSync(tasksFile, markdown(makeDag()));
    fs.writeFileSync(featureFile, JSON.stringify(feature));
    const run = () => spawnSync(process.execPath, [cli, '--file', tasksFile, '--feature-spec', featureFile, '--frontier'], { cwd: root, encoding: 'utf8' });
    let result = run();
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.equal(JSON.parse(result.stdout).acceptanceCoverage, 'PASS');
    feature.acceptance.push('AC-2: invalid entries cause no write');
    fs.writeFileSync(featureFile, JSON.stringify(feature));
    result = run();
    assert.equal(result.status, 1);
    assert.deepEqual(JSON.parse(result.stdout).frontier.ready, []);
    assert.match(result.stdout, /uncovered.*AC-2/);
    feature.featureRef = 'FEAT-another';
    fs.writeFileSync(featureFile, JSON.stringify(feature));
    result = run();
    assert.equal(result.status, 1);
    assert.match(result.stdout, /does not belong/);
    feature.featureRef = 'FEAT-1';
    feature.contractVersion = 'dev-refine/v1';
    feature.acceptance.pop();
    fs.writeFileSync(featureFile, JSON.stringify(feature));
    result = run();
    assert.equal(result.status, 1);
    assert.match(result.stdout, /requires a dev-spec/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('Task frontier refuses a foreign project and symlinked sources instead of mixing worktrees', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-task-project-'));
  try {
    const local = path.join(root, 'local'), foreign = path.join(root, 'foreign');
    fs.mkdirSync(local); fs.mkdirSync(foreign);
    const source = path.join(foreign, 'tasks.md');
    fs.writeFileSync(source, markdown(makeDag()));
    const env = { ...process.env }; delete env.AIB_PROJECT_ROOT;
    const invoke = file => spawnSync(process.execPath, [cli, '--file', file, '--frontier'], { cwd: local, encoding: 'utf8', env });
    let result = invoke(source);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /OUTSIDE_PROJECT/);
    if (process.platform !== 'win32') {
      const link = path.join(local, 'linked-tasks.md');
      fs.symlinkSync(source, link);
      result = invoke(link);
      assert.equal(result.status, 1);
      assert.match(result.stdout, /OUTSIDE_PROJECT/);
    }
    const owned = path.join(local, 'tasks.md');
    fs.copyFileSync(source, owned);
    result = invoke(owned);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.deepEqual(JSON.parse(result.stdout).frontier.ready, ['T-1']);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});


test('read-only Mermaid view projects each declared dependency and isolated task without interpreting labels', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-task-diagram-'));
  try {
    const dag = makeDag();
    dag.tasks.push({...dag.tasks[1], taskRef:'T-3', dependsOn:['T-1']});
    dag.tasks.push({...dag.tasks[1], taskRef:'T-4', dependsOn:['T-2','T-3']});
    dag.tasks.push({...dag.tasks[0], taskRef:'T-5', dependsOn:[], result:'Independent "];\nclick T1 href "https://example.com"'});
    const file=path.join(root,'tasks.md'), source=markdown(dag);
    fs.writeFileSync(file,source);
    const run=()=>spawnSync(process.execPath,[cli,'--file',file,'--diagram'],{cwd:root,encoding:'utf8',env:{...process.env,AIB_PROJECT_ROOT:root}});
    let result=run();
    assert.equal(result.status,0,result.stdout+result.stderr);
    const parsed=JSON.parse(result.stdout), view=parsed.dependencyMermaid, lines=view.split('\n');
    assert.equal(parsed.diagramStatus,'MISSING');
    assert.equal(lines[0],'flowchart TD');
    assert.equal(lines.filter(line=>/^  T\d+\["/.test(line)).length,5);
    assert.deepEqual(lines.filter(line=>line.includes(' --> ')),['  T1 --> T2','  T1 --> T3','  T2 --> T4','  T3 --> T4']);
    assert.ok(lines.some(line=>line.startsWith('  T5["T-5: Independent')));
    assert.equal(lines.find(line=>line.startsWith('  T5[')), '  T5["T-5: Independent click T1 href https://example.com"]');
    assert.doesNotMatch(view,/\n\s*(click|href)\s|\x60/);
    assert.equal(fs.readFileSync(file,'utf8'),source);
    assert.deepEqual(fs.readdirSync(root),['tasks.md']);
    const start='<!-- AIB_TASK_DEPENDENCIES_START -->', end='<!-- AIB_TASK_DEPENDENCIES_END -->', fence=String.fromCharCode(96).repeat(3);
    const projection=[start,fence+'mermaid',view,fence,end,''].join('\n');
    fs.writeFileSync(file,projection+source);
    result=run();
    assert.equal(result.status,0,result.stdout+result.stderr);
    assert.equal(JSON.parse(result.stdout).diagramStatus,'MATCH');
    dag.tasks[3].dependsOn=['T-3'];
    const stale=projection+markdown(dag);
    fs.writeFileSync(file,stale);
    result=run();
    assert.equal(result.status,0,result.stdout+result.stderr);
    assert.equal(JSON.parse(result.stdout).diagramStatus,'STALE');
    assert.equal(fs.readFileSync(file,'utf8'),stale);
    fs.writeFileSync(file,projection+projection+source);
    assert.equal(JSON.parse(run().stdout).diagramStatus,'STALE');
    dag.tasks[4].result+=' '+fence;
    fs.writeFileSync(file,markdown(dag));
    result=run();
    assert.equal(result.status,1);
    assert.match(result.stdout,/TASK_DAG_JSON_BLOCK_AMBIGUOUS/);
    dag.tasks[4].result='Independent';
    dag.tasks[0].dependsOn=['T-4'];
    fs.writeFileSync(file,markdown(dag));
    result=run();
    assert.equal(result.status,1);
    assert.equal(JSON.parse(result.stdout).dependencyMermaid,undefined);
  } finally { fs.rmSync(root,{recursive:true,force:true}); }
});
