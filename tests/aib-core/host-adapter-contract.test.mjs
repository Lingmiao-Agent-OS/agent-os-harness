import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { hostAdapterDigest, validateHostAdapter } from '../../plugins/lingmiao-ai-bridge/contracts/host/validate-host-adapter.mjs';
import { buildHostAdapterObservation } from '../../plugins/lingmiao-ai-bridge/hooks/lib/host-adapter-observation.mjs';

const candidate = 'a'.repeat(40);

function observation(overrides = {}) {
  const value = {
    contract: 'aib/host-adapter/v1',
    host: 'claude',
    scope: { kind: 'project', id: 'project-1', projectRoot: '/workspace/project' },
    source: { kind: 'plugin', id: 'aib', revision: candidate },
    observedAt: '2026-11-27T16:00:00Z',
    version: {
      current: '3.0.4',
      available: null,
      channel: 'stable',
      candidateId: null,
      packageDigest: null
    },
    loadedState: 'loaded',
    capabilities: {
      load: 'SUPPORTED',
      reload: 'SUPPORTED',
      update: 'NOT_RUN',
      events: 'SUPPORTED',
      mcp: 'NOT_RUN'
    },
    events: {
      supported: ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PreCompact', 'Stop', 'SessionEnd'],
      status: 'PASS',
      observation: 'fixture',
      evidenceId: 'ev-host-1'
    },
    update: {
      owner: 'app',
      status: 'NOT_RUN',
      entrypoint: 'app-native-plugin-update',
      restartRequired: true,
      reason: 'APP owns the installation and update entrypoint'
    },
    rollback: {
      supported: false,
      status: 'UNSUPPORTED',
      receiptRef: null,
      reason: 'No component rollback receipt is available'
    },
    verificationStatus: 'PASS',
    evidenceId: 'ev-host-1',
    acceptanceRefs: ['core.host-adapter'],
    environmentDigest: null,
    policyDigest: null
  };
  return { ...value, ...overrides };
}

test('valid host adapter observation is candidate-bound and canonical', () => {
  const value = observation();
  assert.deepEqual(validateHostAdapter(value, { candidate, now: new Date('2026-11-27T17:00:00Z') }), []);
  value.contractDigest = hostAdapterDigest(value);
  assert.deepEqual(validateHostAdapter(value, { candidate, now: new Date('2026-11-27T17:00:00Z') }), []);
});

test('host adapter rejects stale candidates, future observations and unknown event output', () => {
  const value = observation({
    observedAt: '2026-11-27T18:00:00Z',
    events: { ...observation().events, supported: ['UnknownEvent'] }
  });
  const errors = validateHostAdapter(value, { candidate: 'b'.repeat(40), now: new Date('2026-11-27T17:00:00Z') });
  assert.ok(errors.some(error => /stale/.test(error)));
  assert.ok(errors.some(error => /future/.test(error)));
  assert.ok(errors.some(error => /events/.test(error)));
});

test('APP remains the update entrypoint while unsupported rollback is explicit', () => {
  const value = observation({ update: { owner: 'app', status: 'AVAILABLE', entrypoint: 'app-native-plugin-update', restartRequired: true } });
  assert.deepEqual(validateHostAdapter(value, { candidate, now: new Date('2026-11-27T17:00:00Z') }), []);
  value.rollback = { supported: true, status: 'UNSUPPORTED' };
  assert.ok(validateHostAdapter(value, { candidate, now: new Date('2026-11-27T17:00:00Z') }).some(error => /rollback/.test(error)));
});

test('CLI returns machine-readable PASS and BLOCKED results', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-host-contract-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'observation.json');
  const script = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/contracts/host/validate-host-adapter.mjs');
  fs.writeFileSync(file, JSON.stringify(observation()));
  const pass = spawnSync(process.execPath, [script, '--file', file, '--candidate', candidate], { encoding: 'utf8' });
  assert.equal(pass.status, 0, pass.stderr);
  assert.equal(JSON.parse(pass.stdout).status, 'PASS');
  fs.writeFileSync(file, JSON.stringify({ ...observation(), loadedState: 'missing' }));
  const blocked = spawnSync(process.execPath, [script, '--file', file, '--candidate', candidate], { encoding: 'utf8' });
  assert.notEqual(blocked.status, 0);
  assert.equal(JSON.parse(blocked.stdout).status, 'BLOCKED');
});

test('observation builder exposes canonical events and keeps update ownership with APP', () => {
  const value = buildHostAdapterObservation({
    host: 'codex',
    scope: { kind: 'worktree', id: 'worktree-1' },
    source: { kind: 'plugin', id: 'aib', revision: candidate },
    observedAt: '2026-11-27T16:00:00Z',
    version: { current: '3.0.4', available: null, channel: 'stable' },
    loadedState: 'loaded',
    capabilities: { load: 'SUPPORTED', events: 'SUPPORTED' },
    events: { status: 'PASS', observation: 'fixture', evidenceId: 'ev-codex' },
    verificationStatus: 'PASS',
    evidenceId: 'ev-codex'
  });
  assert.deepEqual(value.events.supported, ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PreCompact', 'Stop', 'SessionEnd']);
  assert.equal(value.update.owner, 'app');
  assert.match(value.contractDigest, /^[a-f0-9]{64}$/);
  assert.deepEqual(validateHostAdapter(value, { candidate, now: new Date('2026-11-27T17:00:00Z') }), []);
});

test('host adapter contract is registered with bundled schema and validator', () => {
  const root = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'config/aib-contracts.json'), 'utf8'));
  const entry = registry.contracts.hostAdapter;
  assert.equal(entry.contract, 'aib/host-adapter/v1');
  assert.equal(entry.schema, 'contracts/host/host-adapter.schema.json');
  assert.equal(entry.validator, 'contracts/host/validate-host-adapter.mjs');
  const schema = JSON.parse(fs.readFileSync(path.join(root, entry.schema), 'utf8'));
  assert.equal(schema.$id, 'aib/host-adapter/v1');
  assert.deepEqual([...entry.required].sort(), [...schema.required].sort());
  assert.equal(fs.existsSync(path.join(root, entry.validator)), true);
});
