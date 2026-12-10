#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { contractDigest } from '../../scripts/lib/contract-digest.mjs';

export const HOST_ADAPTER_CONTRACT = 'aib/host-adapter/v1';
export const HOSTS = ['claude', 'codex', 'cursor'];
export const VERIFICATION_STATUSES = ['PASS', 'FAIL', 'SKIPPED', 'NOT_RUN', 'BLOCKED'];
export const CAPABILITY_STATUSES = ['SUPPORTED', 'NOT_RUN', 'BLOCKED', 'UNSUPPORTED'];
export const EVENTS = ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PreCompact', 'Stop', 'SessionEnd'];

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const sha = value => typeof value === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(value);
const digest = value => value === null || (typeof value === 'string' && /^[a-f0-9]{64}$/.test(value));
const unique = values => Array.isArray(values) && values.every(text) && new Set(values).size === values.length;
const date = value => text(value) && Number.isFinite(Date.parse(value));

function withoutDigest(value) {
  if (!object(value)) return value;
  const copy = { ...value };
  delete copy.contractDigest;
  return copy;
}

export function hostAdapterDigest(value) {
  return contractDigest(withoutDigest(value));
}

export function validateHostAdapter(record, { candidate, now = new Date() } = {}) {
  const errors = [];
  if (!object(record)) return ['host adapter observation must be an object'];
  if (record.contract !== HOST_ADAPTER_CONTRACT) errors.push('contract must be aib/host-adapter/v1');
  if (!HOSTS.includes(record.host)) errors.push('host must be claude, codex or cursor');

  const scope = record.scope;
  if (!object(scope) || !['project', 'worktree', 'user', 'system'].includes(scope.kind) || !text(scope.id)) {
    errors.push('scope must include a supported kind and nonempty id');
  }

  const source = record.source;
  if (!object(source) || !['plugin', 'host', 'catalog', 'app', 'cloudcli', 'unknown'].includes(source.kind)
    || !text(source.id) || !sha(source.revision)) {
    errors.push('source must include kind, id and a 40/64 character revision');
  }
  if (candidate !== undefined && (!sha(candidate) || source?.revision !== candidate)) {
    errors.push('source revision is stale for the candidate');
  }
  if (!date(record.observedAt) || Date.parse(record.observedAt) > now.getTime()) errors.push('observedAt must be a non-future ISO timestamp');

  const version = record.version;
  if (!object(version) || !text(version.current) || !(version.available === null || text(version.available))
    || !['preview', 'stable', 'unknown'].includes(version.channel)) {
    errors.push('version must include current, available and channel');
  }
  if (version?.packageDigest !== undefined && !digest(version.packageDigest)) errors.push('version.packageDigest must be SHA-256 or null');
  if (version?.candidateId !== undefined && !(version.candidateId === null || text(version.candidateId))) errors.push('version.candidateId must be nonempty or null');

  if (!['loaded', 'stale', 'missing', 'unknown'].includes(record.loadedState)) errors.push('loadedState is invalid');

  const capabilities = record.capabilities;
  if (!object(capabilities)) errors.push('capabilities must be an object');
  else for (const name of ['load', 'reload', 'update', 'events', 'mcp']) {
    if (!CAPABILITY_STATUSES.includes(capabilities[name])) errors.push('capabilities.' + name + ' is invalid');
  }

  const events = record.events;
  if (!object(events) || !Array.isArray(events.supported) || events.supported.some(event => !EVENTS.includes(event))
    || new Set(events.supported).size !== events.supported.length
    || !VERIFICATION_STATUSES.includes(events.status)
    || !['static', 'fixture', 'host'].includes(events.observation)) {
    errors.push('events must include a valid supported list, status and observation');
  }
  if (events?.evidenceId !== undefined && !(events.evidenceId === null || text(events.evidenceId))) errors.push('events.evidenceId must be nonempty or null');

  const update = record.update;
  if (!object(update) || !['app', 'host', 'cloudcli', 'harness', 'unknown'].includes(update.owner)
    || !['CURRENT', 'AVAILABLE', 'NOT_RUN', 'BLOCKED'].includes(update.status)
    || !text(update.entrypoint) || typeof update.restartRequired !== 'boolean') {
    errors.push('update must include owner, supported status, entrypoint and restartRequired');
  }

  const rollback = record.rollback;
  if (!object(rollback) || typeof rollback.supported !== 'boolean'
    || !['AVAILABLE', 'NOT_RUN', 'BLOCKED', 'UNSUPPORTED'].includes(rollback.status)) {
    errors.push('rollback must include supported and a valid status');
  }
  if (rollback?.receiptRef !== undefined && !(rollback.receiptRef === null || text(rollback.receiptRef))) errors.push('rollback.receiptRef must be nonempty or null');

  if (!VERIFICATION_STATUSES.includes(record.verificationStatus)) errors.push('verificationStatus is invalid');
  for (const field of ['environmentDigest', 'policyDigest', 'contractDigest']) {
    if (record[field] !== undefined && !digest(record[field])) errors.push(field + ' must be SHA-256 or null');
  }
  if (record.acceptanceRefs !== undefined && !unique(record.acceptanceRefs)) errors.push('acceptanceRefs must be unique nonempty strings');
  if (record.evidenceId !== undefined && !(record.evidenceId === null || text(record.evidenceId))) errors.push('evidenceId must be nonempty or null');

  if (record.contractDigest !== undefined && record.contractDigest !== null && record.contractDigest !== hostAdapterDigest(record)) {
    errors.push('contractDigest does not match the canonical observation');
  }
  if (record.verificationStatus === 'PASS' && record.events?.status !== 'PASS') errors.push('PASS host adapter observation requires PASS event observation');
  if (record.verificationStatus === 'PASS' && record.loadedState !== 'loaded') errors.push('PASS host adapter observation requires loadedState=loaded');
  if (record.rollback?.status === 'AVAILABLE' && record.rollback.supported !== true) errors.push('available rollback must be marked supported');
  if (record.rollback?.supported === true && record.rollback?.status === 'UNSUPPORTED') errors.push('supported rollback cannot be UNSUPPORTED');

  return errors;
}

async function main() {
  const args = process.argv.slice(2);
  const fileIndex = args.indexOf('--file');
  const candidateIndex = args.indexOf('--candidate');
  if (fileIndex < 0 || !args[fileIndex + 1] || args[fileIndex + 1].startsWith('--')) throw new Error('Use --file <host-adapter.json> [--candidate <full SHA>]');
  if (candidateIndex >= 0 && (!args[candidateIndex + 1] || args[candidateIndex + 1].startsWith('--'))) throw new Error('--candidate requires a full SHA');
  const file = path.resolve(args[fileIndex + 1]);
  const candidate = candidateIndex >= 0 ? args[candidateIndex + 1] : undefined;
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  const errors = validateHostAdapter(value, { candidate });
  const output = {
    status: errors.length ? 'BLOCKED' : 'PASS',
    contract: HOST_ADAPTER_CONTRACT,
    contractDigest: hostAdapterDigest(value),
    errors
  };
  console.log(JSON.stringify(output));
  process.exitCode = errors.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => {
    console.log(JSON.stringify({ status: 'BLOCKED', contract: HOST_ADAPTER_CONTRACT, errors: [error.message] }));
    process.exitCode = 1;
  });
}
