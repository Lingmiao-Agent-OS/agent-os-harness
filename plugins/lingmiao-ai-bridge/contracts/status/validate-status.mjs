#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateSchema } from '../lib/schema-validation.mjs';
import { contractDigest as digest } from '../../scripts/lib/contract-digest.mjs';

const schema = JSON.parse(fs.readFileSync(new URL('./status.schema.json', import.meta.url), 'utf8'));
const STATUSES = new Set(['PASS','FAIL','SKIPPED','NOT_RUN','BLOCKED']);
const SHA = value => typeof value === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(value);
const DIGEST = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const TEXT = value => typeof value === 'string' && value.trim().length > 0;
const OBJECT = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const TIME = value => typeof value === 'string'
  && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
  && Number.isFinite(Date.parse(value));

function omitDigest(value) {
  const copy = JSON.parse(JSON.stringify(value));
  if (OBJECT(copy?.digests)) delete copy.digests.contractDigest;
  return copy;
}
export function canonicalStatusDigest(value) { return digest(omitDigest(value)); }
export function verificationStatus(value) {
  if (STATUSES.has(value)) return value;
  if (['READY','available','current','installed','ok','initialized'].includes(value)) return 'PASS';
  if (['failed','error'].includes(value)) return 'FAIL';
  if (['blocked','NOT_READY','NOT_INSTALLED','MISSING_CREDENTIAL','INSTALLER_NOT_FOUND'].includes(value)) return 'BLOCKED';
  if (['not_implemented'].includes(value)) return 'SKIPPED';
  return 'NOT_RUN';
}
function capabilityStatus(value) {
  const status = verificationStatus(value);
  return status === 'PASS' ? 'available' : status === 'SKIPPED' ? 'unsupported' : ['FAIL','BLOCKED'].includes(status) ? 'unavailable' : 'unknown';
}
function aggregate(values) {
  const statuses = values.map(verificationStatus);
  if (statuses.includes('FAIL')) return 'FAIL';
  if (statuses.includes('BLOCKED')) return 'BLOCKED';
  if (statuses.includes('NOT_RUN')) return 'NOT_RUN';
  if (statuses.includes('SKIPPED')) return 'SKIPPED';
  return 'PASS';
}
function diag(id, item, source) {
  const status = verificationStatus(item?.status || item?.verificationStatus);
  return { id, status, readOnly: true, message: String(item?.detail || item?.reason || 'Doctor observation completed.'), source, operationId: null };
}
const unique = values => Array.isArray(values) ? [...new Set(values.filter(TEXT))] : [];

export function normalizeDoctorReport(report, options = {}) {
  if (!OBJECT(report)) throw new Error('DOCTOR_REPORT_NOT_OBJECT');
  if (report.contract === 'aib/status/v1') return report;
  const now = options.now instanceof Date ? options.now : new Date();
  const manifest = OBJECT(report.manifest) ? report.manifest : {};
  const checks = Array.isArray(report.checks) ? report.checks : [];
  const components = OBJECT(report.components) ? Object.entries(report.components) : [];
  const observedAt = TIME(report.generatedAt) ? report.generatedAt : now.toISOString();
  const sourceRevision = options.sourceRevision || report.sourceRevision || (typeof options.candidate === 'string' ? options.candidate : options.candidate?.sha || null);
  const candidate = typeof options.candidate === 'string'
    ? { candidateId: options.candidate, sha: options.candidate, version: manifest.version || null, channel: options.channel || 'unknown' }
    : OBJECT(options.candidate) ? { candidateId: options.candidate.candidateId || options.candidate.sha || 'unbound', sha: options.candidate.sha || null, version: options.candidate.version || manifest.version || null, channel: options.candidate.channel || options.channel || 'unknown', manifestDigest: options.candidate.manifestDigest || null, compatibilityProfile: options.candidate.compatibilityProfile || null }
    : report.candidate || null;
  const hostId = TEXT(report.host) ? report.host : 'unknown';
  const hostStatus = verificationStatus(report.hostVerification || report.verificationStatus || (hostId === 'unknown' ? 'NOT_RUN' : 'PASS'));
  const items = [...checks.map((item, index) => diag('check:' + (item?.name || index), item, 'doctor')), ...components.map(([id, item]) => diag('component:' + id, item, 'doctor'))];
  if (!items.length) items.push({ id: 'doctor:report', status: 'NOT_RUN', readOnly: true, message: 'Doctor report contains no observations.', source: 'doctor', operationId: null });
  const version = TEXT(manifest.version) ? manifest.version : TEXT(report.version) ? report.version : 'unknown';
  const values = [...checks.map(item => item?.status), ...components.map(([, item]) => item?.status), hostStatus];
  const result = {
    contract: 'aib/status/v1', readOnly: true,
    scope: { kind: options.scopeKind || 'project', id: options.scopeId || report.projectRoot || 'unknown', ...(TEXT(report.projectRoot) ? { projectRoot: report.projectRoot } : {}) },
    source: { owner: 'harness', kind: 'doctor', id: 'aib:doctor', revision: SHA(sourceRevision) ? sourceRevision : null },
    sourceRevision: SHA(sourceRevision) ? sourceRevision : null,
    candidate, observedAt, verificationStatus: aggregate(values),
    host: { id: hostId, owner: 'host', version: report.hostVersion || null, platform: process.platform, architecture: process.arch, abi: process.versions.modules || null, loadedVersion: report.loadedVersion || null, verificationStatus: hostStatus },
    versions: [{ id: 'harness', owner: 'harness', version, source: 'plugin-manifest', channel: candidate?.channel || options.channel || 'unknown', digest: manifest.digest || manifest.manifestDigest || null, verificationStatus: TEXT(manifest.version) ? 'PASS' : 'NOT_RUN' }],
    capabilities: components.map(([id, item]) => ({ id, owner: 'component', status: capabilityStatus(item?.status || item?.verificationStatus), verificationStatus: verificationStatus(item?.status || item?.verificationStatus), source: item?.source || 'doctor', reason: item?.reason || item?.detail || null })),
    operations: [],
    events: Array.isArray(report.events) ? report.events.map((event, index) => ({ eventId: event?.eventId || 'doctor-event-' + index, type: event?.type || 'diagnostic', sequence: Number.isInteger(event?.sequence) && event.sequence >= 0 ? event.sequence : index, source: event?.source || 'doctor', observedAt: TIME(event?.observedAt) ? event.observedAt : observedAt, revision: SHA(event?.revision) ? event.revision : null, verificationStatus: verificationStatus(event?.status || event?.verificationStatus), cursor: event?.cursor || null })) : [],
    diagnostics: items, evidenceIds: unique(report.evidenceIds), acceptanceRefs: unique(report.acceptanceRefs),
    digests: { environmentDigest: DIGEST(report.environmentDigest) ? report.environmentDigest : null, policyDigest: DIGEST(report.policyDigest) ? report.policyDigest : null, contractDigest: '' }
  };
  result.digests.contractDigest = canonicalStatusDigest(result);
  return result;
}

export function statusErrors(value, { candidate, now = new Date() } = {}) {
  const errors = validateSchema(value, schema);
  if (errors.length) return errors;
  if (!TIME(value.observedAt) || Date.parse(value.observedAt) > now.getTime()) errors.push('observedAt must be a valid non-future timestamp');
  if (value.sourceRevision !== null && !SHA(value.sourceRevision)) errors.push('sourceRevision must be a commit SHA or null');
  if (candidate !== undefined && candidate !== null) {
    const sha = typeof candidate === 'string' ? candidate : candidate.sha;
    if (!SHA(sha)) errors.push('candidate must be a full commit SHA');
    if (!value.candidate || value.candidate.sha !== sha || value.sourceRevision !== sha) errors.push('status is stale for the candidate');
  }
  if (value.candidate?.sha !== null && value.candidate?.sha !== undefined && !SHA(value.candidate.sha)) errors.push('candidate.sha must be a commit SHA or null');
  if (value.candidate?.manifestDigest !== null && value.candidate?.manifestDigest !== undefined && !DIGEST(value.candidate.manifestDigest)) errors.push('candidate.manifestDigest must be SHA-256');
  if (!DIGEST(value.digests.contractDigest) || value.digests.contractDigest !== canonicalStatusDigest(value)) errors.push('digests.contractDigest does not match canonical status');
  for (const [name, items, key] of [['versions', value.versions, 'id'], ['capabilities', value.capabilities, 'id'], ['operations', value.operations, 'operationId'], ['events', value.events, 'eventId'], ['diagnostics', value.diagnostics, 'id'], ['evidenceIds', value.evidenceIds, null], ['acceptanceRefs', value.acceptanceRefs, null]]) {
    const keys = items.map(item => key ? item[key] : item);
    if (new Set(keys).size !== keys.length) errors.push(name + ' contains duplicate identities');
  }
  for (const event of value.events) if (Date.parse(event.observedAt) > now.getTime()) errors.push('event observedAt must not be in the future');
  return errors;
}
export function validateStatus(value, options = {}) {
  const errors = statusErrors(value, options);
  return { status: errors.length ? 'BLOCKED' : 'PASS', contract: 'aib/status/v1', errors, canonicalDigest: errors.length ? null : canonicalStatusDigest(value) };
}

function parseArgs(args) {
  const options = {};
  for (let i = 0; i < args.length; i++) {
    const key = args[i];
    if (!['--file','--candidate','--scope-id'].includes(key) || options[key] || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error('Use --file <doctor-report.json> [--candidate <full SHA>] [--scope-id <id>]');
    options[key] = args[++i];
  }
  if (!options['--file']) throw new Error('--file is required');
  if (options['--candidate'] && !SHA(options['--candidate'])) throw new Error('--candidate must be a full SHA');
  return options;
}
async function main() {
  const options = parseArgs(process.argv.slice(2));
  const value = JSON.parse(fs.readFileSync(path.resolve(options['--file']), 'utf8'));
  const statusReport = value.contract === 'aib/status/v1' ? value : normalizeDoctorReport(value, { candidate: options['--candidate'] || null, scopeId: options['--scope-id'] || null });
  const result = validateStatus(statusReport, { candidate: options['--candidate'] });
  console.log(JSON.stringify({ ...result, statusReport }, null, 2));
  process.exitCode = result.status === 'PASS' ? 0 : 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main().catch(error => { console.log(JSON.stringify({ status: 'BLOCKED', contract: 'aib/status/v1', errors: [error.code || error.message] })); process.exitCode = 1; });
