import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { validateTaskDag } from '../../plugins/lingmiao-ai-bridge/contracts/task/validate-task-dag.mjs';
import { validateDeliveryRecord } from '../../plugins/lingmiao-ai-bridge/contracts/delivery/validate-delivery.mjs';

const task = {
  taskRef: 'TASK-01',
  result: 'Create the first vertical slice',
  dependsOn: [],
  risk: 'medium',
  acceptanceRef: ['AC-01'],
  executionMode: 'native',
  status: 'NOT_RUN',
  verification: ['node --test tests/aib-core/example.test.mjs']
};
const dag = {
  contract: 'dev-tasks/v1',
  tasksRef: 'TASKS-001',
  featureRef: 'FEAT-001',
  contractVersion: 'dev-tasks/v1',
  sourceRefs: ['src-01'],
  statusAuthority: 'Plane / Agent-OS',
  createdAt: '2026-11-22T00:00:00Z',
  tasks: [task]
};

test('Task DAG validator accepts a rooted acyclic contract', () => {
  assert.deepEqual(validateTaskDag(dag), []);
});

test('Task DAG validator rejects unknown dependencies and cycles', () => {
  const invalid = structuredClone(dag);
  invalid.tasks = [
    { ...task, taskRef: 'TASK-01', dependsOn: ['TASK-02'] },
    { ...task, taskRef: 'TASK-02', dependsOn: ['TASK-01'], acceptanceRef: ['AC-02'] }
  ];
  assert.ok(validateTaskDag(invalid).some(error => /cycle|unknown dependency/.test(error)));
});

test('Task DAG validator requires evidence for completed tasks', () => {
  const invalid = structuredClone(dag);
  invalid.tasks[0].status = 'PASS';
  assert.ok(validateTaskDag(invalid).some(error => /PASS requires evidenceRef/.test(error)));
});

const delivery = {
  contractVersion: 'dev-ship/v1',
  shipRef: 'SHIP-001',
  featureRef: 'FEAT-001',
  bugRef: null,
  taskRefs: ['TASK-01'],
  sourceCommit: '1'.repeat(40),
  reviewRef: 'docs/reviews/REV-001/review.json',
  reviewId: 'REV-001',
  reviewResult: 'PASS',
  target: 'pr',
  status: 'PASS',
  evidenceRefs: ['docs/acceptance/EV-001/evidence.json'],
  docsImpact: 'none',
  approval: 'not-required'
};

test('Delivery structural validator accepts a well-formed PR record', () => {
  assert.deepEqual(validateDeliveryRecord(delivery), []);
});

test('Delivery validator rejects PASS without evidence or authority', () => {
  const invalid = structuredClone(delivery);
  invalid.featureRef = null;
  invalid.evidenceRefs = [];
  assert.ok(validateDeliveryRecord(invalid).some(error => /featureRef or bugRef|evidenceRefs/.test(error)));
});

test('OCR adapter fails closed when no verified provider is installed', () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-review-provider-'));
  try {
    const cli = path.resolve('plugins/lingmiao-ai-bridge/providers/ocr/review-provider.mjs');
    const result = spawnSync(process.execPath, [cli, '--mode', 'preview', '--commit', '1'.repeat(40)], {
      cwd,
      env: { ...process.env, PATH: '', AIB_DATA_DIR: path.join(cwd, 'private-aib') },
      encoding: 'utf8'
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /OCR_NOT_INSTALLED|BLOCKED/);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});
