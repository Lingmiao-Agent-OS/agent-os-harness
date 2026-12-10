#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolveProjectRoot, runtimePath, projectGitEnvironment } from '../../../scripts/lib/project-storage.mjs';

const modes = new Set(['draft', 'process', 'run', 'codebase', 'refresh', 'deepen']);
const statuses = new Set(['NOT_RUN', 'RUNNING', 'BLOCKED', 'FAILED', 'COMPLETE']);
const classifications = new Set(['observed', 'reported', 'inferred', 'unknown']);
const verdicts = new Set(['verified', 'unverified', 'disputed', 'overturned']);
const digest = (value) => crypto.createHash('sha256').update(value).digest('hex');
const fail = (code, message) => { throw Object.assign(new Error(message), { code, safeDiagnostic: true }); };
const required = (value, label) => { if (typeof value !== 'string' || !value.trim()) fail('INVALID_INPUT', `${label} must be non-empty`); return value; };
const identifier = (value, label) => { required(value, label); if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,95}$/.test(value)) fail('INVALID_INPUT', `${label} is unsafe`); return value; };
const date = (value, label) => { required(value, label); if (!/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value) || !Number.isFinite(Date.parse(value))) fail('INVALID_INPUT', `${label} is not an ISO date`); return value; };
function secretCheck(value) {
  const text = String(value);
  if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\b(?:gh[pousr]_[a-zA-Z0-9]{20,}|sk-[a-zA-Z0-9_-]{20,})|\bBearer\s+[a-zA-Z0-9._~+/-]{12,}/.test(text)) {
    fail('SENSITIVE_INPUT', 'Credential-like content must be sanitized before discovery storage');
  }
}
function regular(file) {
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.nlink !== 1) fail('UNSAFE_RUNTIME_PATH', 'Discovery files must be regular files with one link');
  return stat;
}
function read(file) { regular(file); return fs.readFileSync(file); }
function immutable(file, content) {
  const bytes = Buffer.isBuffer(content) ? content : Buffer.from(content);
  if (fs.existsSync(file)) {
    if (!read(file).equals(bytes)) fail('IMMUTABLE_CONFLICT', 'An existing source or plan cannot be overwritten; use a new ID');
    return;
  }
  const fd = fs.openSync(file, 'wx', 0o600);
  try { fs.writeFileSync(fd, bytes); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
}
function atomic(file, content) {
  if (fs.existsSync(file)) regular(file);
  const temporary = `${file}.${crypto.randomUUID()}.tmp`;
  try { immutable(temporary, content); fs.renameSync(temporary, file); } finally { try { fs.unlinkSync(temporary); } catch {} }
}
function acquireLock(file) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = fs.openSync(file, 'wx', 0o600);
      const owner = { pid: process.pid, host: os.hostname(), token: crypto.randomUUID() };
      fs.writeFileSync(fd, JSON.stringify(owner)); fs.fsyncSync(fd); const stat = fs.fstatSync(fd); fs.closeSync(fd);
      return () => { try { const current = regular(file); if (current.ino === stat.ino && current.dev === stat.dev) fs.unlinkSync(file); } catch {} };
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const stat = regular(file);
      let owner; try { owner = JSON.parse(read(file)); } catch { fail('DISCOVERY_LOCKED', 'Unrecognized discovery lock; preserve it for inspection'); }
      if (owner.host !== os.hostname() || !Number.isInteger(owner.pid) || owner.pid <= 0 || typeof owner.token !== 'string') fail('DISCOVERY_LOCKED', 'Unrecognized discovery lock owner');
      try { process.kill(owner.pid, 0); fail('DISCOVERY_LOCKED', 'Another discovery writer is active'); } catch (probe) { if (probe.code !== 'ESRCH') throw probe; }
      const current = regular(file);
      if (current.ino !== stat.ino || current.dev !== stat.dev) fail('DISCOVERY_LOCKED', 'Discovery lock changed during inspection');
      fs.unlinkSync(file);
    }
  }
  fail('DISCOVERY_LOCKED', 'Discovery lock could not be acquired');
}
function validateSource(source) {
  identifier(source.id, 'source.id');
  if (!['external', 'import', 'project-context', 'code'].includes(source.kind)) fail('INVALID_SOURCE', 'source.kind must be external, import, project-context or code');
  for (const key of ['uri', 'publisher', 'version', 'license']) required(source[key], `source.${key}`);
  date(source.accessedAt, 'source.accessedAt');
  if (source.publishedAt) date(source.publishedAt, 'source.publishedAt');
  if (/^https?:/i.test(source.uri)) {
    const url = new URL(source.uri);
    if (url.username || url.password || [...url.searchParams.keys()].some((key) => /token|secret|password|auth|cookie|api.?key|signature|credential/i.test(key))) fail('SENSITIVE_INPUT', 'Source URL must not contain credentials');
  } else if (source.kind === 'external') fail('INVALID_SOURCE', 'External evidence requires its original HTTP(S) source URL');
  if (source.kind === 'code' && !/^[a-f0-9]{40}$/i.test(source.sourceCommit || '')) fail('INVALID_SOURCE', 'Code evidence requires a full sourceCommit');
  if (Object.keys(source).some((key) => !['id', 'kind', 'uri', 'publisher', 'version', 'license', 'accessedAt', 'publishedAt', 'sourceCommit', 'sha256', 'digestHash'].includes(key))) fail('INVALID_SOURCE', 'Source contains unsupported metadata fields');
  secretCheck(JSON.stringify(source));
}
function references(refs, state, external) {
  if (!Array.isArray(refs)) fail('INVALID_CLAIM', 'sourceRefs must be an array');
  for (const ref of refs) {
    if (!ref || !Object.hasOwn(state.sources, ref.id)) fail('INVALID_CLAIM', 'sourceRefs contains an unknown source');
    required(ref.location, 'sourceRef.location');
    const allowed = external === 'observed' ? ['external'] : ['external', 'import'];
    if (external && !allowed.includes(state.sources[ref.id].kind)) fail('EVIDENCE_FIREWALL', 'Project context cannot establish an external fact; imports support attributed reports only');
  }
}
function validateClaim(claim, state) {
  identifier(claim.id, 'claim.id'); required(claim.text, 'claim.text');
  if (!classifications.has(claim.classification) || typeof claim.external !== 'boolean') fail('INVALID_CLAIM', 'Claim requires a classification and an explicit external flag');
  if (!['high', 'medium', 'low'].includes(claim.confidence)) fail('INVALID_CLAIM', 'Claim requires an explicit confidence');
  references(claim.sourceRefs, state, claim.external && ['observed', 'reported'].includes(claim.classification) ? claim.classification : false);
  if (['observed', 'reported'].includes(claim.classification) && !claim.sourceRefs.length) fail('EVIDENCE_FIREWALL', 'Observed/reported claims require retained evidence');
  if (claim.confidence === 'high') fail('INVALID_CLAIM', 'New claims are unverified; high confidence requires a verification event');
  if (claim.revises !== undefined && !Object.hasOwn(state.claims, claim.revises)) fail('INVALID_CLAIM', 'revises must refer to an existing claim');
  if (Object.keys(claim).some((key) => !['id', 'text', 'classification', 'external', 'confidence', 'sourceRefs', 'revises', 'freshnessDays'].includes(key))) fail('INVALID_CLAIM', 'Claim contains unsupported fields');
  if (claim.freshnessDays !== undefined && (!Number.isFinite(claim.freshnessDays) || claim.freshnessDays <= 0)) fail('INVALID_CLAIM', 'freshnessDays must be positive');
  secretCheck(JSON.stringify(claim));
}
function applyEvent(state, event) {
  const data = event.data;
  if (event.type === 'init') return { ...data, revision: event.sequence, updatedAt: event.at, sources: {}, claims: {}, verifications: [], continuations: [] };
  if (event.type === 'source') state.sources[data.id] = data;
  else if (event.type === 'claim') state.claims[data.id] = { ...data, verification: 'unverified' };
  else if (event.type === 'verify') { state.verifications.push(data); state.claims[data.claimId].verification = data.verdict; state.claims[data.claimId].confidence = data.verdict === 'verified' ? 'high' : 'low'; }
  else if (event.type === 'status') { state.status = data.status; state.nextAction = data.nextAction; state.reason = data.reason; }
  else if (event.type === 'continue') { state.continuations.push(data); state.mode = data.mode; state.status = 'RUNNING'; state.nextAction = data.nextAction; }
  else fail('CORRUPT_RUN', 'Unknown discovery event');
  state.revision = event.sequence; state.updatedAt = event.at;
  return state;
}
function replay(file, projectRoot, slug, runId) {
  if (!fs.existsSync(file)) return { state: null, events: [] };
  const text = read(file).toString('utf8');
  if (!text.endsWith('\n')) fail('CORRUPT_RUN', 'Incomplete discovery journal; preserve the original for manual recovery');
  let state = null; const events = [];
  for (const line of text.trimEnd().split('\n')) {
    let event; try { event = JSON.parse(line); } catch { fail('CORRUPT_RUN', 'Invalid discovery journal'); }
    if (event.sequence !== events.length + 1 || (!state && event.type !== 'init') || (state && event.type === 'init')) fail('CORRUPT_RUN', 'Discovery event sequence is invalid');
    if (event.hash !== digest(JSON.stringify({ sequence: event.sequence, previous: event.previous, at: event.at, type: event.type, data: event.data })) || event.previous !== (events.at(-1)?.hash || null)) fail('CORRUPT_RUN', 'Discovery journal integrity check failed');
    state = applyEvent(state, event); events.push(event);
  }
  if (state?.projectRoot !== projectRoot || state.slug !== slug || state.runId !== runId) fail('PROJECT_MISMATCH', 'Discovery run belongs to another project/worktree');
  return { state, events };
}
function verifyStored(state, atPath) {
  if (digest(read(atPath('plan.md'))) !== state.planHash) fail('CORRUPT_RUN', 'Discovery plan changed after initialization');
  for (const source of Object.values(state.sources)) {
    validateSource(source);
    if (digest(read(atPath('sources', `${source.id}.raw`))) !== source.sha256 || digest(read(atPath('digests', `${source.id}.md`))) !== source.digestHash) fail('CORRUPT_RUN', 'Discovery source or digest failed its integrity check');
  }
}
function projections(state, atPath) {
  atomic(atPath('status.json'), JSON.stringify(state, null, 2) + '\n');
  atomic(atPath('claims.jsonl'), Object.values(state.claims).map((claim) => JSON.stringify(claim)).join('\n') + (Object.keys(state.claims).length ? '\n' : ''));
}
function summarize(state, directory, now) {
  const claims = Object.values(state.claims); const tally = Object.fromEntries([...verdicts].map((verdict) => [verdict, claims.filter((claim) => claim.verification === verdict).length]));
  const staleClaimIds = claims.filter((claim) => claim.freshnessDays && claim.sourceRefs.some((ref) => {
    const source = state.sources[ref.id]; const published = source.publishedAt;
    return !published || now - Date.parse(published) > claim.freshnessDays * 86400000;
  })).map((claim) => claim.id);
  return { status: 'PASS', validationScope: 'stored-evidence-contract', hostVerification: 'NOT_RUN', directory, mode: state.mode, researchStatus: state.status, revision: state.revision, nextAction: state.nextAction, sourceIds: Object.keys(state.sources), claims: tally, staleClaimIds };
}

/** Deterministic evidence storage only; the host Agent still researches and judges claims. */
export function discoveryRun({ action, projectRoot, cwd, env = process.env, slug, runId, data = {}, sourceFile, digestFile, planFile, expectedRevision, now = Date.now() }) {
  identifier(slug, 'slug'); identifier(runId, 'runId');
  const root = fs.realpathSync(resolveProjectRoot({ cwd, root: projectRoot, env }));
  const atPath = (...parts) => runtimePath(root, 'discovery', slug, runId, ...parts);
  const directory = atPath(); const journal = atPath('events.jsonl');
  if (!['init', 'source', 'claim', 'verify', 'status', 'continue', 'resume', 'check'].includes(action)) fail('INVALID_ACTION', 'Unknown discovery action');
  if (!fs.existsSync(directory) && action !== 'init') fail('MISSING_RUN', 'Initialize this discovery run first');
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const unlock = acquireLock(atPath('.write.lock'));
  try {
    let { state, events } = replay(journal, root, slug, runId);
    if (state) verifyStored(state, atPath);
    if (expectedRevision !== undefined && Number(expectedRevision) !== (state?.revision || 0)) fail('STALE_REVISION', 'Discovery run changed; resume before retrying');
    const append = (type, value) => {
      const event = { sequence: events.length + 1, previous: events.at(-1)?.hash || null, at: new Date(now).toISOString(), type, data: value };
      event.hash = digest(JSON.stringify(event));
      if (fs.existsSync(journal)) regular(journal);
      const fd = fs.openSync(journal, 'a', 0o600);
      try { fs.writeFileSync(fd, JSON.stringify(event) + '\n'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
      state = applyEvent(state, event); events.push(event);
    };
    if (action === 'init') {
      if (state) fail('RUN_EXISTS', 'Run already exists; use resume or continue');
      if (!modes.has(data.mode) || ['refresh', 'deepen'].includes(data.mode)) fail('INVALID_MODE', 'Initialize draft/process/run/codebase; continue an existing run for refresh/deepen');
      required(data.decision, 'decision');
      if (data.mode === 'codebase' && !/^[a-f0-9]{40}$/i.test(data.sourceCommit || '')) fail('INVALID_INPUT', 'Codebase mode requires a full sourceCommit');
      const plan = read(required(planFile, 'planFile')); required(plan.toString('utf8'), 'plan'); secretCheck(plan); secretCheck(JSON.stringify(data));
      immutable(atPath('plan.md'), plan);
      for (const folder of ['sources', 'digests']) fs.mkdirSync(atPath(folder), { recursive: true, mode: 0o700 });
      append('init', { contractVersion: 'dev-discover-run/v1', projectRoot: root, slug, runId, mode: data.mode, decision: data.decision, sourceCommit: data.sourceCommit || null, planHash: digest(plan), startedAt: new Date(now).toISOString(), status: 'NOT_RUN', nextAction: 'Acquire evidence or record a blocked prerequisite' });
    } else {
      if (!state) fail('MISSING_RUN', 'Discovery journal is absent; retry the original initialization');
      if (['source', 'claim', 'verify'].includes(action) && state.status === 'COMPLETE') fail('RUN_COMPLETE', 'Use continue with refresh/deepen before extending a complete run');
      if (action === 'source') {
        validateSource(data);
        if (state.mode === 'codebase' && data.kind === 'code' && data.sourceCommit !== state.sourceCommit) fail('COMMIT_MISMATCH', 'Codebase evidence must match the pinned sourceCommit');
        const source = read(required(sourceFile, 'sourceFile')); const summary = read(required(digestFile, 'digestFile'));
        required(summary.toString('utf8'), 'digest'); secretCheck(source); secretCheck(summary);
        if (data.kind === 'code') {
          if (path.isAbsolute(data.uri) || path.win32.isAbsolute(data.uri) || data.uri.split(/[/\\]/).includes('..') || data.uri.includes('\0')) fail('INVALID_SOURCE', 'Code URI must be a repository-relative path');
          const pinned = spawnSync('git', ['-C', root, 'show', `${data.sourceCommit}:${data.uri}`], { env: projectGitEnvironment(env), encoding: null, timeout: 10000, maxBuffer: 32 * 1024 * 1024, windowsHide: true });
          if (pinned.status !== 0 || !pinned.stdout.equals(source)) fail('COMMIT_MISMATCH', 'Code snapshot does not equal the file at the pinned commit');
        }
        const record = { ...data, sha256: digest(source), digestHash: digest(summary) };
        if (state.sources[data.id]) {
          if (JSON.stringify(state.sources[data.id]) !== JSON.stringify(record)) fail('IMMUTABLE_CONFLICT', 'Source ID is already bound to different content or metadata');
        } else { immutable(atPath('sources', `${data.id}.raw`), source); immutable(atPath('digests', `${data.id}.md`), summary); append('source', record); }
      } else if (action === 'claim') {
        validateClaim(data, state);
        if (Object.hasOwn(state.claims, data.id)) fail('IMMUTABLE_CONFLICT', 'Claim IDs are immutable; add a new claim with revises');
        append('claim', data);
      } else if (action === 'verify') {
        const claim = state.claims[data.claimId];
        if (!Object.hasOwn(state.claims, data.claimId) || !verdicts.has(data.verdict)) fail('INVALID_VERIFICATION', 'Verification requires an existing claim and a known verdict');
        required(data.reviewer, 'reviewer'); required(data.reason, 'reason');
        references(data.sourceRefs, state, claim.external ? claim.classification === 'observed' ? 'observed' : true : false);
        if (data.verdict === 'verified' && (!data.sourceRefs.length || (claim.external && !data.sourceRefs.some((ref) => !claim.sourceRefs.some((prior) => state.sources[prior.id].publisher.toLowerCase() === state.sources[ref.id].publisher.toLowerCase()))))) fail('EVIDENCE_FIREWALL', 'Verified external claims require a separately identified publisher; semantic independence still needs reviewer judgment');
        secretCheck(JSON.stringify(data)); append('verify', data);
      } else if (action === 'status') {
        if (!statuses.has(data.status)) fail('INVALID_STATUS', 'Unknown discovery lifecycle status');
        required(data.nextAction, 'nextAction'); required(data.reason, 'reason'); secretCheck(JSON.stringify(data));
        if (state.status === 'COMPLETE') fail('RUN_COMPLETE', 'Use continue to reopen a completed run');
        if (data.status === 'COMPLETE' && state.mode !== 'draft' && (!Object.keys(state.sources).length || !Object.keys(state.claims).length)) fail('INCOMPLETE_EVIDENCE', 'Non-draft completion needs retained sources, digests and claims');
        append('status', { status: data.status, nextAction: data.nextAction, reason: data.reason });
      } else if (action === 'continue') {
        if (!['refresh', 'deepen'].includes(data.mode)) fail('INVALID_MODE', 'Continuation mode must be refresh or deepen');
        required(data.scope, 'scope'); required(data.nextAction, 'nextAction'); secretCheck(JSON.stringify(data));
        append('continue', { mode: data.mode, scope: data.scope, nextAction: data.nextAction, fromRevision: state.revision });
      }
    }
    // The journal is authoritative. Resume repairs derived files after an interrupted write.
    if (action !== 'check') projections(state, atPath);
    return summarize(state, directory, now);
  } finally { unlock(); }
}

function main() {
  try {
    const args = process.argv.slice(2); const action = args.shift(); const options = { action };
    const names = { '--project-root': 'projectRoot', '--slug': 'slug', '--run-id': 'runId', '--source-file': 'sourceFile', '--digest-file': 'digestFile', '--plan-file': 'planFile', '--expected-revision': 'expectedRevision' };
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--json') continue;
      if (args[i] === '--data' && args[i + 1]) { options.data = JSON.parse(read(args[++i]).toString('utf8')); continue; }
      const key = names[args[i]];
      if (!key || !args[i + 1] || args[i + 1].startsWith('--')) fail('INVALID_INPUT', 'Use an action, --slug, --run-id and supported option/value pairs');
      options[key] = args[++i];
    }
    console.log(JSON.stringify(discoveryRun(options)));
  } catch (error) {
    // Never print raw input or parser errors, which can contain credentials.
    console.log(JSON.stringify({ status: 'BLOCKED', code: error.safeDiagnostic ? error.code : 'DISCOVERY_ERROR', message: error.safeDiagnostic ? error.message : 'Invalid or unreadable discovery input; inspect the local file', hostVerification: 'NOT_RUN' }));
    process.exitCode = 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
