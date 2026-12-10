import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { parseContractJSON } from './contract-json.mjs';
import { projectGitEnvironment, runtimePath } from './project-storage.mjs';

// A bounded read-only guard plus local receipts, NOT a file migration engine.
const MAX_INPUT = 512 * 1024;
const MAX_FILES = 128;
const MAX_FILE_BYTES = 16 * 1024 * 1024;
const MAX_TOTAL_BYTES = 64 * 1024 * 1024;
const SHA = /^[a-f0-9]{64}$/;
const REV = /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = value => hash(JSON.stringify(value));
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fail = code => { throw Object.assign(new Error(code), { code }); };
const keys = (value, expected) => value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).length === expected.length && expected.every(key => Object.hasOwn(value, key));
const rel = (root, file) => path.relative(root, file).split(path.sep).join('/');
const within = (root, file) => {
  const name = path.relative(root, file);
  return name === '' || (!path.isAbsolute(name) && name !== '..' && !name.startsWith('..' + path.sep));
};
const folded = name => name.normalize('NFC').toLowerCase();
const overlaps = (a, b) => a === b || a.startsWith(b + '/') || b.startsWith(a + '/');

function safeRelative(name) {
  if (typeof name !== 'string' || !name || name.length > 1024 || /[\x00-\x1f\x7f\\:<>|?*"]/.test(name) ||
      path.posix.isAbsolute(name) || path.win32.isAbsolute(name)) fail('UNSAFE_PLAN_PATH');
  for (const part of name.split('/')) {
    if (!part || part === '.' || part === '..' || /[ .]$/.test(part) ||
        /^(\.git|\.aib-runtime|\.lingmiao|\.octop-memory(?:\.json)?|node_modules)$/i.test(part) ||
        /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part)) fail('UNSAFE_PLAN_PATH');
  }
  return name;
}

function parsePlan(text) {
  if (typeof text !== 'string' || Buffer.byteLength(text) > MAX_INPUT) fail('PLAN_INPUT_LIMIT');
  let value;
  try { value = parseContractJSON(text); } catch { fail('INVALID_PLAN_JSON'); }
  if (!keys(value, ['schemaVersion', 'projectRoot', 'revision', 'changes']) ||
      value.schemaVersion !== 1 || typeof value.projectRoot !== 'string' || typeof value.revision !== 'string' || !REV.test(value.revision) ||
      !Array.isArray(value.changes) || value.changes.length < 1 || value.changes.length > MAX_FILES) fail('INVALID_PLAN_SHAPE');
  const changes = [];
  for (const entry of value.changes) {
    if (!keys(entry, ['path', 'before', 'after']) ||
        ![entry.before, entry.after].every(x => x === null || (typeof x === 'string' && SHA.test(x))) ||
        entry.before === entry.after) fail('INVALID_PLAN_CHANGE');
    const name = safeRelative(entry.path);
    if (changes.some(previous => overlaps(folded(previous.path), folded(name)))) fail('OVERLAPPING_PLAN_PATHS');
    changes.push({ path: name, before: entry.before, after: entry.after });
  }
  return { schemaVersion: 1, projectRoot: value.projectRoot, revision: value.revision, changes };
}

function git(root, args, env, { accepted = [0], literal = false } = {}) {
  const result = spawnSync('git', ['-C', root, '-c', 'core.fsmonitor=false', ...(literal ? ['--literal-pathspecs'] : []), ...args], {
    env: { ...projectGitEnvironment(env), GIT_OPTIONAL_LOCKS: '0' },
    encoding: 'buffer', timeout: 10000, maxBuffer: 8 * 1024 * 1024, windowsHide: true,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  if (result.error || !accepted.includes(result.status)) fail('GIT_INSPECTION_FAILED');
  return { status: result.status, bytes: result.stdout || Buffer.alloc(0) };
}
function utf8(bytes) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { fail('UNSUPPORTED_PATH_ENCODING'); }
}
const gitText = result => utf8(result.bytes).replace(/\r?\n$/, '');
function identity(context, env) {
  const projectRoot = path.resolve(context.root);
  const root = fs.realpathSync(projectRoot);
  let worktree;
  try { worktree = fs.realpathSync(gitText(git(root, ['rev-parse', '--show-toplevel'], env))); }
  catch { fail('GIT_WORKTREE_REQUIRED'); }
  if (!within(worktree, root)) fail('PROJECT_OUTSIDE_WORKTREE');
  const gitDir = fs.realpathSync(gitText(git(root, ['rev-parse', '--absolute-git-dir'], env)));
  const revision = gitText(git(root, ['rev-parse', '--verify', 'HEAD'], env));
  if (!REV.test(revision)) fail('GIT_HEAD_REQUIRED');
  const branch = git(root, ['symbolic-ref', '--quiet', 'HEAD'], env, { accepted: [0, 1] });
  return { projectRoot, root, worktree, gitDir, revision, branch: branch.status === 0 ? gitText(branch) : null };
}

function inspectFile(root, name, budget) {
  let current = root;
  const parts = name.split('/');
  for (let i = 0; i < parts.length; i++) {
    current = path.join(current, parts[i]);
    let st;
    try { st = fs.lstatSync(current); }
    catch (error) {
      if (error.code === 'ENOENT') return { sha256: null, executable: null };
      fail('PATH_INSPECTION_FAILED');
    }
    if (st.isSymbolicLink()) fail('SYMLINK_PLAN_PATH');
    if (i < parts.length - 1) {
      if (!st.isDirectory() || fs.existsSync(path.join(current, '.git'))) fail('UNSAFE_PLAN_ANCESTOR');
      continue;
    }
    if (!st.isFile() || st.nlink !== 1) fail('UNSAFE_PLAN_FILE');
    if (st.size > MAX_FILE_BYTES || budget.bytes + st.size > MAX_TOTAL_BYTES) fail('PLAN_FILE_LIMIT');
    const fd = fs.openSync(current, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
    try {
      const opened = fs.fstatSync(fd);
      if (!opened.isFile() || opened.dev !== st.dev || opened.ino !== st.ino || opened.size !== st.size ||
          opened.nlink !== 1) fail('PLAN_FILE_CHANGED');
      const bytes = Buffer.alloc(st.size);
      let offset = 0;
      while (offset < bytes.length) {
        const count = fs.readSync(fd, bytes, offset, bytes.length - offset, offset);
        if (!count) fail('PLAN_FILE_CHANGED');
        offset += count;
      }
      const end = fs.fstatSync(fd), leaf = fs.lstatSync(current);
      if (end.size !== st.size || end.mtimeMs !== st.mtimeMs || end.ctimeMs !== st.ctimeMs ||
          leaf.isSymbolicLink() || leaf.dev !== st.dev || leaf.ino !== st.ino) fail('PLAN_FILE_CHANGED');
      budget.bytes += bytes.length;
      return { sha256: hash(bytes), executable: process.platform === 'win32' ? null : Boolean(st.mode & 0o111) };
    } finally { fs.closeSync(fd); }
  }
  fail('UNSAFE_PLAN_PATH');
}

function ignored(id, name, env) {
  // check-ignore does not support the global literal-pathspec flag. Names
  // have already been validated, cannot start with pathspec magic or options.
  return git(id.worktree, ['check-ignore', '--no-index', '--', name], env, { accepted: [0, 1] }).status === 0;
}
function inspect(id, plan, env) {
  const names = plan.changes.map(change => rel(id.worktree, path.join(id.root, change.path)));
  const byName = new Map(names.map((name, i) => [name, plan.changes[i].path]));
  const statusScope = rel(id.worktree, id.root);
  const statusArgs = ['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all', '--ignore-submodules=none'];
  if (statusScope) statusArgs.push('--', statusScope);
  const dirty = utf8(git(id.worktree, statusArgs, env, { literal: true }).bytes).split('\0').filter(Boolean).map(line => {
    if (line[2] !== ' ') fail('INVALID_GIT_STATUS');
    return { status: line.slice(0, 2), path: line.slice(3) };
  });
  const index = new Map();
  const raw = utf8(git(id.worktree, ['ls-files', '-v', '--stage', '-z', '--', ...names], env, { literal: true }).bytes);
  for (const line of raw.split('\0').filter(Boolean)) {
    const match = /^([A-Za-z]) (100644|100755) ([a-f0-9]{40}(?:[a-f0-9]{24})?) 0\t([\s\S]+)$/.exec(line);
    if (!match || match[1] !== 'H' || !byName.has(match[4]) || index.has(match[4])) fail('UNSAFE_GIT_INDEX_ENTRY');
    index.set(match[4], { mode: match[2], oid: match[3] });
  }
  const budget = { bytes: 0 };
  return plan.changes.map((change, i) => {
    const name = names[i];
    return { path: change.path, ...inspectFile(id.root, change.path, budget), index: index.get(name) || null,
      dirty: dirty.filter(item => overlaps(folded(item.path), folded(name))),
      ignored: change.before === null ? ignored(id, name, env) : false };
  });
}

function boundReceipt(context, token, env) {
  if (typeof token !== 'string' || !SHA.test(token)) fail('INVALID_APPROVAL_TOKEN');
  const id = identity(context, env);
  const file = runtimePath(id.root, 'document-migrations', token + '.json');
  let record;
  try {
    const st = fs.lstatSync(file);
    if (!st.isFile() || st.isSymbolicLink() || st.nlink !== 1 || st.size > 4 * MAX_INPUT) fail('UNSAFE_RECEIPT');
    record = parseContractJSON(fs.readFileSync(file, 'utf8'));
  } catch { fail('MISSING_OR_INVALID_RECEIPT'); }
  if (!keys(record, ['token', 'binding']) || record.token !== token ||
      !keys(record.binding, ['identity', 'plan', 'before']) || digest(record.binding) !== token ||
      !equal(record.binding.identity, id)) fail('RECEIPT_BINDING_CHANGED');
  const plan = parsePlan(JSON.stringify(record.binding.plan));
  if (!Array.isArray(record.binding.before) || record.binding.before.length !== plan.changes.length) fail('INVALID_RECEIPT');
  return { id, record, plan };
}

function saveReceipt(id, filename, value, env) {
  const directory = runtimePath(id.root, 'document-migrations');
  const file = runtimePath(id.root, 'document-migrations', filename);
  const gitName = rel(id.worktree, file);
  if (!ignored(id, gitName, env)) fail('RECEIPT_NOT_IGNORED_RUN_DOCTOR');
  if (git(id.worktree, ['ls-files', '-z', '--', gitName], env, { literal: true }).bytes.length) fail('RECEIPT_ALREADY_TRACKED');
  const bytes = JSON.stringify(value, null, 2) + '\n';
  const existing = () => {
    let st;
    try { st = fs.lstatSync(file); } catch (error) {
      if (error.code === 'ENOENT') return false;
      throw error;
    }
    if (!st.isFile() || st.isSymbolicLink() || st.nlink !== 1 || st.size > 4 * MAX_INPUT ||
        fs.readFileSync(file, 'utf8') !== bytes) fail('RECEIPT_CONFLICT');
    return true;
  };
  if (existing()) return { file, recorded: false, writeAttempted: false };
  let temp;
  try {
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
    runtimePath(id.root, 'document-migrations', filename);
    temp = runtimePath(id.root, 'document-migrations', '.receipt-' + randomUUID() + '.tmp');
    fs.writeFileSync(temp, bytes, { flag: 'wx', mode: 0o600 });
    // Publish without overwriting an existing receipt.
    try { fs.linkSync(temp, file); return { file, recorded: true, writeAttempted: true }; }
    catch (error) {
      if (error.code !== 'EEXIST' || !existing()) throw error;
      return { file, recorded: false, writeAttempted: true };
    }
  } catch (error) {
    error.receiptWriteAttempted = true;
    throw error;
  } finally {
    if (temp && fs.existsSync(temp)) {
      try { fs.unlinkSync(temp); } catch (error) { error.receiptWriteAttempted = true; throw error; }
    }
  }
}

/** Preview is read-only. Confirmation must reproduce the exact approved binding. */
export function validateDocumentPlan(context, text, { confirm = false, approval, env = process.env } = {}) {
  const plan = parsePlan(text), id = identity(context, env);
  if (plan.projectRoot !== id.projectRoot || plan.revision !== id.revision) fail('PLAN_PROJECT_OR_REVISION_CHANGED');
  const before = inspect(id, plan, env);
  const issues = [];
  for (let i = 0; i < plan.changes.length; i++) {
    const change = plan.changes[i], current = before[i];
    if (current.sha256 !== change.before) issues.push({ path: change.path, reason: 'SOURCE_OR_TARGET_CHANGED' });
    if (current.dirty.length || (change.before === null ? Boolean(current.index) : !current.index)) {
      issues.push({ path: change.path, reason: 'RELATED_PATH_NOT_CLEAN_TRACKED_BASELINE' });
    }
    if (current.ignored) issues.push({ path: change.path, reason: 'IGNORED_TARGET' });
  }
  if (issues.length) return { status: 'BLOCKED', issues, readOnly: true, recorded: false };
  if (!equal(identity(context, env), id)) fail('PLAN_PROJECT_OR_REVISION_CHANGED');
  const binding = { identity: id, plan, before };
  const token = digest(binding);
  if (confirm && token !== approval) fail('APPROVED_PLAN_CHANGED');
  if (!confirm) return { status: 'PASS', approvalToken: token, plan, before, readOnly: true,
    recorded: false, approvalRequired: true, execution: 'NOT_RUN' };
  const saved = saveReceipt(id, token + '.json', { token, binding }, env);
  return { status: 'PASS', approvalToken: token, plan, before, readOnly: !saved.writeAttempted,
    receipt: saved.file, recorded: saved.recorded, execution: 'NOT_RUN' };
}

/** Observe actual bytes/index, never execute, resume, or roll back edits. */
export function inspectDocumentProgress(context, token, { record = false, env = process.env } = {}) {
  const { id, record: approved, plan } = boundReceipt(context, token, env);
  const observed = inspect(id, plan, env);
  const changes = plan.changes.map((change, i) => {
    const current = observed[i], initial = approved.binding.before[i];
    if (!initial || initial.path !== change.path || initial.sha256 !== change.before) fail('INVALID_RECEIPT');
    const expectedMode = change.before === null ? (process.platform === 'win32' ? null : false) : initial.executable;
    let state = 'unexpected';
    if (current.sha256 === change.before && current.executable === initial.executable &&
        equal(current.index, initial.index) && current.dirty.length === 0 && !current.ignored) state = 'pending';
    else if (current.sha256 === change.after && (change.after === null || current.executable === expectedMode) && !current.ignored) {
      // For Git mv or a staged edit, verify the actual index blob as well.
      // Filters/EOL normalization can prevent equality; report for Agent review.
      let indexMatches = equal(current.index, initial.index);
      if (!indexMatches && change.after === null) indexMatches = current.index === null;
      if (!indexMatches && change.after !== null && current.index) {
        const blob = git(id.worktree, ['cat-file', 'blob', current.index.oid], env).bytes;
        indexMatches = hash(blob) === change.after &&
          (process.platform === 'win32' || (current.index.mode === '100755') === expectedMode);
      }
      if (indexMatches) state = 'applied';
    }
    return { path: change.path, before: change.before, after: change.after, observed: current, state,
      rollback: state === 'applied' ? (change.before === null ? 'review-exact-new-file-removal' : 'review-restore-from-approved-revision') :
        state === 'pending' ? 'none' : 'stop-and-review' };
  });
  if (!equal(identity(context, env), id)) fail('RECEIPT_BINDING_CHANGED');
  const status = changes.some(x => x.state === 'unexpected') ? 'BLOCKED' :
    changes.every(x => x.state === 'applied') ? 'PASS' : 'NOT_RUN';
  const result = { status, approvalToken: token, revision: id.revision, changes, readOnly: true,
    recorded: false, semanticVerification: 'NOT_RUN', rollbackAutomatic: false,
    scope: 'approved paths only; Agent must review full diff and references' };
  if (!record) return result;
  const saved = saveReceipt(id, token + '-progress-' + randomUUID() + '.json',
    { ...result, observedAt: new Date().toISOString() }, env);
  return { ...result, readOnly: !saved.writeAttempted, recorded: saved.recorded, receipt: saved.file };
}

export function readDocumentPlanInput(fd = 0) {
  if (fd === 0 && process.stdin.isTTY) fail('PLAN_JSON_STDIN_REQUIRED');
  const parts = []; let size = 0;
  const buffer = Buffer.alloc(8192);
  for (;;) {
    const count = fs.readSync(fd, buffer, 0, buffer.length, null);
    if (!count) break;
    size += count;
    if (size > MAX_INPUT) fail('PLAN_INPUT_LIMIT');
    parts.push(Buffer.from(buffer.subarray(0, count)));
  }
  return utf8(Buffer.concat(parts));
}
