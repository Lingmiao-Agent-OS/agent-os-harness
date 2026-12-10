import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  CORE_SCENARIO_CONTRACT,
  CORE_SCENARIO_IDS,
  CORE_SCENARIO_PROFILE,
  coreScenarioDigest,
  coreScenarioErrors
} from '../../plugins/lingmiao-ai-bridge/contracts/acceptance/core-scenarios.mjs';
import { contractDigest, verifyHandoffErrors } from '../../plugins/lingmiao-ai-bridge/contracts/review/review-contract.mjs';

const candidate = 'a'.repeat(40);
const target = { host: 'claude', platform: 'macos', architecture: 'arm64' };

function fixture() {
  const evidence = CORE_SCENARIO_IDS.map((id, index) => ({
    evidenceId: 'E-' + id,
    kind: 'integration',
    commandOrUrl: 'host-command:' + id,
    status: 'PASS',
    observedAt: '2026-11-27T00:00:0' + index + 'Z',
    sourceRevision: candidate,
    artifacts: ['artifacts/' + id + '.json'],
    acceptanceRefs: ['CORE-' + id],
    observation: 'real host observation',
    observationKind: 'host-command',
    hostVerification: 'PASS',
    candidateSha: candidate,
    packageDigest: 'b'.repeat(64),
    artifactDigest: 'c'.repeat(64),
    environmentDigest: 'd'.repeat(64),
    policyDigest: 'e'.repeat(64),
    contractDigest: 'f'.repeat(64),
    host: { name: 'claude', platform: 'macos', architecture: 'arm64' }
  }));
  const matrix = {
    contract: CORE_SCENARIO_CONTRACT,
    profile: CORE_SCENARIO_PROFILE,
    candidateSha: candidate,
    requiredScenarioIds: [...CORE_SCENARIO_IDS],
    rows: CORE_SCENARIO_IDS.map((id, index) => ({
      id,
      required: true,
      status: 'PASS',
      evidenceIds: [evidence[index].evidenceId],
      acceptanceRefs: [...evidence[index].acceptanceRefs],
      target: { ...target }
    }))
  };
  matrix.digest = coreScenarioDigest(matrix);
  return { evidence, verificationHandoff: { candidateSha: candidate, acceptanceProfile: CORE_SCENARIO_PROFILE, coreScenarios: matrix } };
}

test('D13.4 accepts six current-candidate passing core scenarios', () => {
  const index = fixture();
  assert.deepEqual(coreScenarioErrors(index, { candidate, requirePass: true }), []);
});

test('D13.4 blocks a missing matrix, stale evidence and non-PASS row', () => {
  const missing = { verificationHandoff: { candidateSha: candidate }, evidence: [] };
  assert.ok(coreScenarioErrors(missing, { candidate, requirePass: true }).some(error => /matrix is required/.test(error)));

  const stale = fixture();
  stale.evidence[0].sourceRevision = 'b'.repeat(40);
  assert.ok(coreScenarioErrors(stale, { candidate, requirePass: true }).some(error => /stale/.test(error)));

  const pending = fixture();
  pending.verificationHandoff.coreScenarios.rows[0].status = 'NOT_RUN';
  pending.verificationHandoff.coreScenarios.rows[0].reason = 'real host unavailable';
  pending.verificationHandoff.coreScenarios.digest = coreScenarioDigest(pending.verificationHandoff.coreScenarios);
  assert.ok(coreScenarioErrors(pending, { candidate, requirePass: true }).some(error => /not PASS/.test(error)));
});

test('D13.4 blocks fixture/static evidence even when status is PASS', () => {
  const index = fixture();
  index.evidence[0].observationKind = 'fixture';
  assert.ok(coreScenarioErrors(index, { candidate, requirePass: true }).some(error => /real host evidence/.test(error)));

  const fixtureKind = fixture();
  fixtureKind.evidence[0].kind = 'fixture';
  assert.ok(coreScenarioErrors(fixtureKind, { candidate, requirePass: true }).some(error => /real host evidence/.test(error)));

  const syntheticCommand = fixture();
  syntheticCommand.evidence[0].commandOrUrl = 'fixture:host-command';
  assert.ok(coreScenarioErrors(syntheticCommand, { candidate, requirePass: true }).some(error => /real host evidence/.test(error)));
});

test('D13.4 rejects an empty acceptance reference set', () => {
  const index = fixture();
  index.verificationHandoff.coreScenarios.rows[0].acceptanceRefs = [];
  index.verificationHandoff.coreScenarios.digest = coreScenarioDigest(index.verificationHandoff.coreScenarios);
  assert.ok(coreScenarioErrors(index, { candidate, requirePass: true }).some(error => /invalid D13.4 core scenario row/.test(error)));
});

test('D13.4 rejects evidence from a different host target', () => {
  const index = fixture();
  index.evidence[0].host.platform = 'windows';
  assert.ok(coreScenarioErrors(index, { candidate, requirePass: true }).some(error => /target does not match/.test(error)));
});

test('D13.4 rejects a tampered matrix digest', () => {
  const index = fixture();
  index.verificationHandoff.coreScenarios.rows[0].target.host = 'codex';
  assert.ok(coreScenarioErrors(index, { candidate, requirePass: true }).some(error => /invalid/.test(error)));
});

test('core scenario CLI is read-only and distinguishes PASS from BLOCKED', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-core-scenarios-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'evidence.json');
  const cli = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/contracts/acceptance/validate-core-scenarios.mjs');
  fs.writeFileSync(file, JSON.stringify(fixture()));
  const pass = spawnSync(process.execPath, [cli, '--file', file, '--candidate', candidate, '--require-pass'], { encoding: 'utf8' });
  assert.equal(pass.status, 0, pass.stderr);
  assert.equal(JSON.parse(pass.stdout).status, 'PASS');
  const before = fs.readFileSync(file, 'utf8');
  const blocked = spawnSync(process.execPath, [cli, '--file', file, '--candidate', 'b'.repeat(40), '--require-pass'], { encoding: 'utf8' });
  assert.equal(blocked.status, 1);
  assert.equal(JSON.parse(blocked.stdout).status, 'BLOCKED');
  assert.equal(fs.readFileSync(file, 'utf8'), before);
});

test('D13.4 profile blocks Review when any core scenario is not PASS', () => {
  const index = fixture();
  const evidence = index.evidence;
  index.verificationHandoff = {
    contract: 'verify-handoff/v1',
    runId: 'V1',
    repositoryId: 'github.com/example/repo',
    baseSha: 'b'.repeat(40),
    candidateSha: candidate,
    mergeBaseSha: 'b'.repeat(40),
    diffDigest: 'c'.repeat(64),
    evidenceDigest: contractDigest(evidence),
    policyDigest: 'd'.repeat(64),
    environmentDigest: 'e'.repeat(64),
    contracts: { featureSpecDigest: 'f'.repeat(64) },
    baseline: null,
    profile: 'targeted',
    acceptanceProfile: CORE_SCENARIO_PROFILE,
    acceptanceMatrix: CORE_SCENARIO_IDS.map((id, i) => ({
      id: 'CORE-' + id,
      required: true,
      acceptanceRefs: evidence[i].acceptanceRefs,
      evidenceIds: [evidence[i].evidenceId]
    })),
    coreScenarios: index.verificationHandoff.coreScenarios
  };
  assert.deepEqual(verifyHandoffErrors(index, { candidate }), []);
  delete index.verificationHandoff.acceptanceProfile;
  assert.ok(verifyHandoffErrors(index, { candidate }).some(error => /acceptance profile/.test(error)));
  index.verificationHandoff.acceptanceProfile = CORE_SCENARIO_PROFILE;
  index.verificationHandoff.coreScenarios.rows[0].status = 'BLOCKED';
  index.verificationHandoff.coreScenarios.rows[0].reason = 'host unavailable';
  index.verificationHandoff.coreScenarios.digest = coreScenarioDigest(index.verificationHandoff.coreScenarios);
  assert.ok(verifyHandoffErrors(index, { candidate }).some(error => /not PASS/.test(error)));
});
