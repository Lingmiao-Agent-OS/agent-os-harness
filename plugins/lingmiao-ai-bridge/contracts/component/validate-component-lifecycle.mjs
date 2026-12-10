import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const OPERATION_STATUSES = new Set(['PLANNED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'INTERRUPTED', 'NOT_RUN', 'BLOCKED']);
const VERIFICATION_STATUSES = new Set(['PASS', 'FAIL', 'SKIPPED', 'NOT_RUN', 'BLOCKED']);
const CHANNELS = new Set(['preview', 'stable', 'unknown']);
const DIGEST = /^[a-f0-9]{64}$/;

function issue(pathName, message) { return { path: pathName, message }; }
function object(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
function isIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && !Number.isNaN(Date.parse(value));
}

export function validateComponentLifecycle(value, { now = new Date() } = {}) {
  const errors = [];
  if (!object(value)) return { status: 'FAIL', valid: false, errors: [issue('$', 'receipt must be an object')] };
  const required = ['contract','operationId','componentId','owner','scope','operation','operationStatus','verificationStatus','observedAt','source','candidate','before','after','rollback','concurrency','evidenceIds'];
  for (const key of required) if (!(key in value)) errors.push(issue('$.' + key, 'required'));
  if (value.contract !== 'aib/component-lifecycle/v1') errors.push(issue('$.contract', 'must be aib/component-lifecycle/v1'));
  if (value.owner !== 'harness') errors.push(issue('$.owner', 'must be harness'));
  if (typeof value.operationId !== 'string' || !value.operationId.trim()) errors.push(issue('$.operationId', 'must be a non-empty string'));
  if (typeof value.componentId !== 'string' || !/^[a-z0-9][a-z0-9.-]{0,95}$/.test(value.componentId)) errors.push(issue('$.componentId', 'must be a lowercase component id'));
  if (!object(value.scope) || !['host','project','user','plugin'].includes(value.scope.kind)) errors.push(issue('$.scope.kind', 'must be host, project, user or plugin'));
  if (!['inspect','install','upgrade','repair','restore','rollback','remove'].includes(value.operation)) errors.push(issue('$.operation', 'unsupported operation'));
  if (!OPERATION_STATUSES.has(value.operationStatus)) errors.push(issue('$.operationStatus', 'invalid operation status'));
  if (!VERIFICATION_STATUSES.has(value.verificationStatus)) errors.push(issue('$.verificationStatus', 'invalid verification status'));
  if (!isIsoDate(value.observedAt)) errors.push(issue('$.observedAt', 'must be an ISO-8601 timestamp'));
  else if (Date.parse(value.observedAt) > now.getTime() + 60000) errors.push(issue('$.observedAt', 'cannot be in the future'));
  if (!object(value.source) || !['bundled','marketplace','registry','local','host','unknown'].includes(value.source.kind) || typeof value.source.ref !== 'string' || !value.source.ref) errors.push(issue('$.source', 'kind and ref are required'));
  if (!object(value.candidate) || typeof value.candidate.id !== 'string' || !value.candidate.id || typeof value.candidate.version !== 'string' || !value.candidate.version || !CHANNELS.has(value.candidate.channel) || !DIGEST.test(value.candidate.artifactDigest || '')) errors.push(issue('$.candidate', 'id, version, channel and 64-character artifactDigest are required'));
  for (const field of ['before','after']) {
    const item = value[field];
    if (item !== null && !object(item)) errors.push(issue('$.' + field, 'must be an object or null'));
    if (object(item)) {
      if (item.artifactDigest !== undefined && item.artifactDigest !== null && !DIGEST.test(item.artifactDigest)) errors.push(issue('$.' + field + '.artifactDigest', 'must be a 64-character lowercase digest'));
      if (item.loaded !== undefined && item.loaded !== null && typeof item.loaded !== 'boolean') errors.push(issue('$.' + field + '.loaded', 'must be boolean or null'));
    }
  }
  if (!object(value.rollback) || typeof value.rollback.supported !== 'boolean' || typeof value.rollback.attempted !== 'boolean' || !VERIFICATION_STATUSES.has(value.rollback.verificationStatus)) errors.push(issue('$.rollback', 'supported, attempted and verificationStatus are required'));
  if (value.rollback?.attempted && !value.rollback.reference) errors.push(issue('$.rollback.reference', 'required when rollback was attempted'));
  if (!object(value.concurrency) || typeof value.concurrency.idempotencyKey !== 'string' || !value.concurrency.idempotencyKey) errors.push(issue('$.concurrency', 'idempotencyKey is required'));
  if (!Array.isArray(value.evidenceIds) || value.evidenceIds.some((id) => typeof id !== 'string' || !id) || new Set(value.evidenceIds).size !== value.evidenceIds.length) errors.push(issue('$.evidenceIds', 'must be a unique string array'));
  if (value.operationStatus === 'SUCCEEDED' && value.verificationStatus !== 'PASS') errors.push(issue('$.verificationStatus', 'SUCCEEDED requires PASS'));
  if (value.operationStatus === 'SUCCEEDED' && value.candidate?.channel === 'unknown') errors.push(issue('$.candidate.channel', 'successful activation requires preview or stable channel'));
  if (value.verificationStatus === 'PASS' && (!Array.isArray(value.evidenceIds) || value.evidenceIds.length === 0)) errors.push(issue('$.evidenceIds', 'PASS requires at least one evidence id'));
  if (value.verificationStatus === 'PASS' && value.operationStatus !== 'SUCCEEDED') errors.push(issue('$.operationStatus', 'PASS requires SUCCEEDED'));
  if (value.operationStatus === 'NOT_RUN' && !value.unsupportedReason && !value.reason) errors.push(issue('$.reason', 'NOT_RUN requires reason or unsupportedReason'));
  if (value.operationStatus === 'BLOCKED' && !value.reason) errors.push(issue('$.reason', 'BLOCKED requires reason'));
  if (value.operationStatus === 'FAILED' && !value.reason) errors.push(issue('$.reason', 'FAILED requires reason'));
  if (value.operation === 'rollback' && !value.rollback.attempted && value.operationStatus === 'SUCCEEDED') errors.push(issue('$.rollback.attempted', 'rollback operation cannot succeed without attempted rollback'));
  if (value.operation === 'rollback' && value.operationStatus === 'SUCCEEDED' && value.rollback.supported !== true) errors.push(issue('$.rollback.supported', 'rollback operation cannot succeed when rollback is unsupported'));
  if (value.oldSessionBlocked === true && value.restartRequired !== true) errors.push(issue('$.restartRequired', 'oldSessionBlocked requires restartRequired'));
  if (value.candidate.channel === 'preview' && value.operationStatus === 'SUCCEEDED' && !value.candidate.signature) errors.push(issue('$.candidate.signature', 'preview activation requires an integrity signature'));
  if (value.source?.artifactDigest && value.candidate?.artifactDigest && value.source.artifactDigest !== value.candidate.artifactDigest) errors.push(issue('$.candidate.artifactDigest', 'must match source.artifactDigest when both are provided'));
  if (value.operation === 'rollback' && value.operationStatus === 'SUCCEEDED') {
    if (value.rollback.supported !== true) errors.push(issue('$.rollback.supported', 'successful rollback requires supported=true'));
    if (value.rollback.attempted !== true) errors.push(issue('$.rollback.attempted', 'successful rollback requires attempted=true'));
    if (value.rollback.verificationStatus !== 'PASS') errors.push(issue('$.rollback.verificationStatus', 'successful rollback requires PASS verification'));
    if (!Array.isArray(value.evidenceIds) || value.evidenceIds.length < 2) errors.push(issue('$.evidenceIds', 'successful rollback requires independent operation and rollback evidence'));
  }
  return { status: errors.length ? 'FAIL' : 'PASS', valid: errors.length === 0, errors };
}

function readInput(file) { return !file || file === '-' ? JSON.parse(fs.readFileSync(0, 'utf8')) : JSON.parse(fs.readFileSync(path.resolve(file), 'utf8')); }

if (import.meta.url === 'file://' + process.argv[1]) {
  try { const result = validateComponentLifecycle(readInput(process.argv[2] || '-')); console.log(JSON.stringify(result, null, 2)); process.exitCode = result.valid ? 0 : 1; }
  catch (error) { console.log(JSON.stringify({ status: 'FAIL', valid: false, errors: [{ path: '$', message: error.code || error.message }] }, null, 2)); process.exitCode = 1; }
}
