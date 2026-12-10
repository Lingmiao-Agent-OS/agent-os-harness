import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseContractJSON } from './contract-json.mjs';
import { projectIdentity, gitText } from './project-git.mjs';

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const hash = value => createHash('sha256').update(value).digest('hex');
const MAX_JSON = 4 * 1024 * 1024;

export function redactText(value) {
  return value
    .replace(/(authorization\s*[:=]\s*bearer\s+)[^\s,;]+/gi, '$1[REDACTED]')
    .replace(/((?:(?:api[_-]?key|access[_-]?token|refresh[_-]?token|id[_-]?token|token|password|passwd|secret|authorization)["']?\s*[:=]\s*["']?))[^\s"',;]+/gi, '$1[REDACTED]')
    .replace(/\b(?:sk-[A-Za-z0-9_-]{8,}|gh[pousr]_[A-Za-z0-9_]{12,}|github_pat_[A-Za-z0-9_]{12,})\b/g, '[REDACTED]')
    .replace(/(https?:\/\/)[^/\s@]+@/gi, '$1[REDACTED]@')
    .replace(/([?&](?:token|key|api_key|access_token|signature|sig|password)=)[^&#\s]+/gi, '$1[REDACTED]');
}

export function redactValue(value, key = '') {
  if (/(?:token|secret|password|passwd|authorization|api[_-]?key|credential)/i.test(key)) return '[REDACTED]';
  if (typeof value === 'string') return redactText(value);
  if (Array.isArray(value)) return value.map(item => redactValue(item));
  if (object(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redactValue(v, k)]));
  return value;
}

// Bounded strict JSON, never expose parser input or read symlinks.
export function readRuntimeJSON(file) {
  let fd;
  try {
    const before = fs.lstatSync(file);
    if (!before.isFile() || before.isSymbolicLink() || before.nlink !== 1 || before.size > MAX_JSON) throw Error('UNSAFE_RUNTIME_JSON');
    fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
    const stat = fs.fstatSync(fd);
    if (stat.dev !== before.dev || stat.ino !== before.ino || !stat.isFile() || stat.size > MAX_JSON) throw Error('UNSAFE_RUNTIME_JSON');
    const bytes = Buffer.alloc(stat.size);
    let offset = 0;
    while (offset < bytes.length) {
      const n = fs.readSync(fd, bytes, offset, bytes.length - offset, offset);
      if (!n) break;
      offset += n;
    }
    const after = fs.lstatSync(file);
    if (offset !== stat.size || after.dev !== stat.dev || after.ino !== stat.ino || after.size !== stat.size || after.mtimeMs !== stat.mtimeMs || after.ctimeMs !== stat.ctimeMs) throw Error('RUNTIME_JSON_CHANGED');
    const value = parseContractJSON(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!object(value)) throw Error('RUNTIME_JSON_NOT_OBJECT');
    return { value, digest: hash(bytes), mode: stat.mode & 0o777 };
  } catch (error) {
    if (error.code === 'ENOENT' && fd === undefined) return { value: null, digest: null, mode: 0o600 };
    throw Error('RUNTIME_JSON_UNAVAILABLE');
  } finally { if (fd !== undefined) fs.closeSync(fd); }
}

export function currentBinding(root) {
  const projectRoot = fs.realpathSync(root);
  try {
    const id = projectIdentity(projectRoot);
    const branch = gitText(projectRoot, ['branch', '--show-current']).replace(/\r?\n$/, '');
    return { projectRoot, worktreeId: id.worktreeId, head: id.head, branch };
  } catch { return { projectRoot, worktreeId: null, head: null, branch: null }; }
}

const pointerFields = ['featureRef','taskRef','bugRef','specRef','dagRef','evidenceRef','reviewRef','deliveryRef','projectContextRef','taskStatus','route','nextRoute','sourceRevision','candidateSha','updatedAt','projectRoot'];
const safeScalar = value => typeof value === 'string' ? redactText(value).slice(0, 500) : typeof value === 'number' || typeof value === 'boolean' ? value : null;

export function checkpointSummary(checkpoint) {
  if (!object(checkpoint)) return null;
  const out = {};
  for (const key of pointerFields) if (Object.hasOwn(checkpoint, key)) out[key] = safeScalar(checkpoint[key]);
  if (object(checkpoint.nextStep)) {
    out.nextStep = {};
    for (const key of ['route','action','status','confidence','resume','sourceSession','handoff','updatedAt']) {
      if (Object.hasOwn(checkpoint.nextStep,key)) out.nextStep[key] = safeScalar(checkpoint.nextStep[key]);
    }
  }
  return out;
}

export function inspectCheckpoint(checkpoint, binding, sourceSession = null) {
  if (!object(checkpoint)) return { status: 'missing', reason: 'NO_CHECKPOINT' };
  const pointer = object(checkpoint.nextStep) ? checkpoint.nextStep : null;
  const bound = pointer?.binding || checkpoint.binding || checkpoint;
  if ([checkpoint.projectRoot, bound.projectRoot].some(value => typeof value === 'string' && path.resolve(value) !== binding.projectRoot)) {
    return { status: 'blocked', reason: 'CHECKPOINT_PROJECT_MISMATCH' };
  }
  if (bound.worktreeId && bound.worktreeId !== binding.worktreeId) return { status: 'blocked', reason: 'CHECKPOINT_WORKTREE_MISMATCH' };
  const head = bound.head || checkpoint.sourceRevision || checkpoint.candidateSha;
  if (head && binding.head && head !== binding.head) return { status: 'stale', reason: 'CHECKPOINT_HEAD_CHANGED' };
  if (typeof bound.branch === 'string' && binding.branch !== null && bound.branch !== binding.branch) return { status: 'stale', reason: 'CHECKPOINT_BRANCH_CHANGED' };
  if (sourceSession && (pointer?.sourceSession || checkpoint.sessionId) && sourceSession !== (pointer?.sourceSession || checkpoint.sessionId)) {
    return { status: 'stale', reason: 'CHECKPOINT_SESSION_CHANGED' };
  }
  if (!binding.worktreeId || !binding.head || bound.projectRoot !== binding.projectRoot || bound.worktreeId !== binding.worktreeId || head !== binding.head || bound.branch !== binding.branch) {
    return { status: 'unbound', reason: 'CHECKPOINT_SCOPE_NOT_PROVEN' };
  }
  // A mechanical binding is only a hint. Owning Skill must revalidate DAG/evidence.
  return { status: 'current', reason: 'CHECKPOINT_SCOPE_MATCH', resume: 'review-required' };
}
