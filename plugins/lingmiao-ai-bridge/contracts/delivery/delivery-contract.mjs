#!/usr/bin/env node
import { contractDigest } from '../../scripts/lib/contract-digest.mjs';
import { coreScenarioErrors } from '../acceptance/core-scenarios.mjs';

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const sha = value => typeof value === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(value);
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

export const deliveryPhases = [
  'preflight', 'candidate', 'review', 'documentation', 'target',
  'wait', 'smoke', 'receipt', 'retrospective'
];
export const deliveryTargets = [
  'pr', 'merge', 'release', 'deploy-test', 'deploy-canary',
  'deploy-prod', 'deploy', 'handoff'
];
export const targetVerdicts = [
  'PR_READY', 'MERGED_UNVERIFIED', 'STAGING_VERIFIED',
  'CANARY_VERIFIED', 'DEPLOYED_AND_VERIFIED',
  'DEPLOYED_UNVERIFIED', 'ROLLBACK_PENDING', 'REVERTED',
  'DEGRADED', 'MERGED_NO_DEPLOY'
];
export const operationStatuses = [
  'OBSERVED', 'SUBMITTED', 'SUCCEEDED', 'FAILED',
  'UNKNOWN', 'BLOCKED', 'PENDING'
];
export const ciStatuses = [
  'PASS', 'PENDING', 'FAIL', 'NO_CHECKS', 'ERROR', 'UNKNOWN'
];
export const retryClasses = [
  'transient-provider', 'queue', 'code-or-test', 'migration',
  'policy', 'auth', 'permission', 'schema', 'head-drift', 'unknown'
];

export { contractDigest };

export function candidateDigest(candidate) {
  if (!object(candidate)) throw new Error('delivery candidate must be an object');
  const { candidateId: ignored, ...identity } = candidate;
  return contractDigest(identity);
}

export function makeIdempotencyKey({ shipRef, candidateId, target, environment = 'none', operation }) {
  if (![shipRef, candidateId, target, operation].every(text)) throw new Error('delivery idempotency identity is incomplete');
  return [shipRef, candidateId, target, environment || 'none', operation]
    .map(value => String(value).trim().replace(/[^a-zA-Z0-9._:@/-]+/g, '_')).join('/');
}

export function classifyRetry({ status, errorClass, attempt = 1, automaticBudget = 1 } = {}) {
  const klass = retryClasses.includes(errorClass) ? errorClass : 'unknown';
  const transient = ['transient-provider', 'queue'].includes(klass);
  const allowed = transient && status !== 'PASS' && attempt <= automaticBudget;
  return {
    class: klass,
    automatic: allowed,
    next: allowed ? 'retry-same-idempotency-key' : (
      ['auth', 'permission', 'schema', 'head-drift', 'unknown'].includes(klass)
        ? 'BLOCKED'
        : 'route-owner-or-approval'
    )
  };
}

export function deliveryV2Errors(record, { candidate } = {}) {
  if (!object(record) || record.contractVersion !== 'dev-ship/v2') return [];
  const errors = [];
  const c = record.candidate;
  if (!object(c)) return ['delivery candidate is required for dev-ship/v2'];
  const requiredSha = ['baseSha', 'mergeBaseSha', 'candidateSha'];
  if (requiredSha.some(key => !sha(c[key]))) errors.push('delivery candidate requires full base/merge-base/candidate SHAs');
  for (const key of ['treeDigest', 'diffDigest', 'verifyHandoffDigest', 'reviewTupleDigest', 'policyDigest', 'environmentDigest']) {
    if (!digest(c[key])) errors.push('delivery candidate requires ' + key);
  }
  if (!text(c.repositoryId) || !text(c.branch) || !text(c.baseBranch)) errors.push('delivery candidate repository and branch identity are required');
  if (candidate && c.candidateSha !== candidate) errors.push('delivery candidate SHA does not match delivery candidate');
  if (record.sourceCommit !== c.candidateSha) errors.push('delivery sourceCommit does not match delivery candidate');
  if (!text(c.candidateId) || candidateDigest(c) !== c.candidateId) errors.push('delivery candidateId is not the canonical candidate digest');
  if (!deliveryPhases.includes(record.phase)) errors.push('delivery phase is invalid');
  if (!deliveryTargets.includes(record.target)) errors.push('delivery target is invalid for dev-ship/v2');
  const approvalTargets = ['merge', 'release', 'deploy-test', 'deploy-canary', 'deploy-prod', 'deploy'];
  if (record.status === 'PASS' && approvalTargets.includes(record.target) && record.approval !== 'granted') {
    errors.push('passing merge/release/deploy delivery requires granted approval');
  }
  const requiredVerdict = {
    'deploy-test': 'STAGING_VERIFIED',
    'deploy-canary': 'CANARY_VERIFIED',
    'deploy-prod': 'DEPLOYED_AND_VERIFIED',
    deploy: 'DEPLOYED_AND_VERIFIED'
  }[record.target];
  if (record.status === 'PASS' && requiredVerdict && record.targetVerdict !== requiredVerdict) {
    errors.push('passing deployment requires target-specific verified verdict');
  }

  const operations = record.operations === undefined ? [] : record.operations;
  if (!Array.isArray(operations)) errors.push('delivery operations must be an array');
  else {
    const keys = new Set();
    for (const operation of operations) {
      if (!object(operation) || !text(operation.operationId) || !text(operation.operation)
        || !text(operation.provider) || !operationStatuses.includes(operation.status)
        || !text(operation.observedAt) || !Number.isFinite(Date.parse(operation.observedAt))
        || operation.candidateId !== c.candidateId || !text(operation.idempotencyKey)) {
        errors.push('invalid delivery operation receipt'); continue;
      }
      if (keys.has(operation.idempotencyKey)) errors.push('duplicate delivery operation idempotency key');
      keys.add(operation.idempotencyKey);
      let expected;
      try {
        expected = makeIdempotencyKey({
          shipRef: record.shipRef,
          candidateId: c.candidateId,
          target: record.target,
          environment: operation.environment,
          operation: operation.operation
        });
      } catch { expected = null; }
      if (expected && expected !== operation.idempotencyKey) errors.push('delivery operation idempotency key mismatch');
      if (operation.status === 'SUCCEEDED' && !text(operation.remoteId)) errors.push('succeeded delivery operation requires remoteId');
      if (operation.status === 'UNKNOWN' && !text(operation.resumeAction)) errors.push('unknown delivery operation requires resumeAction');
    }
  }

  const ci = record.ci;
  if (ci !== undefined) {
    if (!object(ci) || !Array.isArray(ci.observations)) errors.push('delivery ci requires observations');
    else for (const observation of ci.observations) {
      if (!object(observation) || !text(observation.provider) || !text(observation.runId)
        || !sha(observation.headSha) || observation.headSha !== c.candidateSha
        || !ciStatuses.includes(observation.status) || !text(observation.observedAt)
        || !Number.isFinite(Date.parse(observation.observedAt))) errors.push('invalid candidate-bound CI observation');
    }
    if (ci.retry !== undefined && (!object(ci.retry) || !Number.isSafeInteger(ci.retry.automaticBudget)
      || ci.retry.automaticBudget < 0 || ci.retry.automaticBudget > 1)) errors.push('CI automatic retry budget must be 0 or 1');
  }

  const migration = record.migration;
  if (migration?.detected === true) {
    if (!text(migration.planRef) || !digest(migration.planDigest)
      || !['expand-migrate-contract', 'project-native', 'none'].includes(migration.mode)
      || !['PASS', 'FAIL', 'BLOCKED', 'NOT_RUN'].includes(migration.compatibility)
      || !object(migration.dryRun) || !['PASS', 'FAIL', 'BLOCKED', 'NOT_RUN'].includes(migration.dryRun.status)
      || !text(migration.rollbackStrategy)) errors.push('detected migration requires plan, compatibility, dry-run and rollback strategy');
    if (migration.irreversible === true && migration.approval !== 'granted') errors.push('irreversible migration requires explicit approval');
  }

  const rollout = record.rollout;
  if (record.status === 'PASS' && ['deploy-test', 'deploy-canary', 'deploy-prod', 'deploy'].includes(record.target)
    && (!object(rollout) || rollout.status !== 'PASS')) {
    errors.push('passing deployment requires a PASS rollout receipt');
  }
  if (rollout !== undefined) {
    if (!object(rollout) || !['test', 'staging', 'canary', 'production'].includes(rollout.environment)
      || !digest(rollout.artifactDigest) || !sha(rollout.candidateSha)
      || rollout.candidateSha !== c.candidateSha || !['PASS', 'FAIL', 'BLOCKED', 'NOT_RUN'].includes(rollout.status)) {
      errors.push('invalid candidate-bound rollout receipt');
    }
    if (rollout.status === 'PASS' && (!text(rollout.deploymentId) || !text(rollout.observedRevision)
      || !text(rollout.smokeEvidenceRef))) errors.push('passing rollout requires deployment revision and smoke evidence');
  }

  const rollback = record.rollback;
  if (rollback !== undefined) {
    if (!object(rollback) || !['NOT_REQUESTED', 'REQUESTED', 'PENDING', 'APPLIED', 'VERIFIED', 'FAILED'].includes(rollback.status)) errors.push('invalid rollback status');
    if (['APPLIED', 'VERIFIED'].includes(rollback.status) && !text(rollback.evidenceRef)) errors.push('applied rollback requires evidenceRef');
    if (rollback.status === 'VERIFIED' && rollback.candidateSha !== c.candidateSha) errors.push('rollback receipt must retain original candidate SHA');
  }

  if (record.targetVerdict !== undefined && !targetVerdicts.includes(record.targetVerdict)) errors.push('invalid targetVerdict');
  return errors;
}

export function deliveryV2BindingErrors(record, { handoff, review } = {}) {
  if (!object(record) || record.contractVersion !== 'dev-ship/v2') return [];
  const errors = [];
  const candidate = record.candidate;
  const h = handoff?.verificationHandoff;
  const tuple = review?.reviewTuple;
  if (!object(h)) errors.push('dev-ship/v2 requires one retained Verify handoff');
  if (object(h) && (h.acceptanceProfile === 'd13.4-core' || h.coreScenarios)) {
    if (h.acceptanceProfile !== 'd13.4-core') errors.push('D13.4 core scenarios require the d13.4-core acceptance profile');
    errors.push(...coreScenarioErrors(handoff, { candidate: candidate?.candidateSha, requirePass: true }));
  }
  if (!object(tuple)) errors.push('dev-ship/v2 requires one retained Review tuple');
  if (!object(candidate) || !object(h) || !object(tuple)) return errors;
  for (const key of ['baseSha', 'mergeBaseSha', 'candidateSha', 'diffDigest']) {
    if (candidate[key] !== h[key]) errors.push('delivery candidate does not match retained Verify handoff: ' + key);
  }
  if (candidate.verifyHandoffDigest !== contractDigest(h)) errors.push('delivery candidate verifyHandoffDigest is not bound to retained Verify handoff');
  if (candidate.reviewTupleDigest !== contractDigest(tuple)) errors.push('delivery candidate reviewTupleDigest is not bound to retained Review tuple');
  return errors;
}

export function validateDeliveryV2(record, options = {}) {
  const errors = deliveryV2Errors(record, options);
  return { status: errors.length ? 'BLOCKED' : 'PASS', errors };
}
