#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { managedOcrBinary } from './ocr-installer.mjs';
import { projectGitEnvironment, resolveProjectRoot } from '../../scripts/lib/project-storage.mjs';
import { parseContractJSON } from '../../scripts/lib/contract-json.mjs';

const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const revision = value => typeof value === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(value);
const safePath = value => nonempty(value) && !value.startsWith('-') && !/[\0\r\n\\]/.test(value)
  && !path.posix.isAbsolute(value) && !path.win32.isAbsolute(value)
  && !value.split('/').some(part => !part || part === '..' || part === '.' || part === '.git');
const count = value => Number.isSafeInteger(value) && value >= 0;

function findExecutable(command, env = process.env) {
  const candidates = command.includes('/') || command.includes('\\') ? [path.resolve(command)]
    : (env.PATH || '').split(path.delimiter).filter(Boolean).map(dir => path.join(dir, command));
  for (const candidate of candidates) {
    try {
      if (fs.statSync(candidate).isFile() && (process.platform === 'win32' || fs.accessSync(candidate, fs.constants.X_OK) === undefined)) return candidate;
    } catch { /* continue */ }
  }
  return null;
}

export function resolveBinary(env = process.env) {
  if (env.AIB_OCR_BIN) return findExecutable(env.AIB_OCR_BIN, env);
  if (env.AIB_DATA_DIR) {
    try {
      const managed = managedOcrBinary(env.AIB_DATA_DIR);
      if (managed?.binary) return managed.binary;
    } catch (error) {
      return { error: error.code || 'OCR_MANAGED_BINARY_UNVERIFIED' };
    }
  }
  return findExecutable('ocr', env);
}

// Delegation has no LLM/network credential requirement. An allowlist also avoids
// inherited Git, NODE_OPTIONS and loader overrides changing the selected project.
export function reviewProviderEnvironment(env = process.env) {
  const allowed = /^(?:PATH|PATHEXT|SystemRoot|SYSTEMROOT|WINDIR|COMSPEC|HOME|USERPROFILE|TMP|TEMP|TMPDIR|LANG|LC_[A-Z_]+|XDG_CONFIG_HOME|XDG_CACHE_HOME|XDG_DATA_HOME|XDG_STATE_HOME)$/;
  return { ...Object.fromEntries(Object.entries(env).filter(([key]) => allowed.test(key))), OCR_NO_UPDATE: '1' };
}

function git(root, env, args) {
  const result = spawnSync('git', ['-C', root, ...args], {
    env: projectGitEnvironment(reviewProviderEnvironment(env)), encoding: 'utf8', timeout: 5000,
    maxBuffer: 1024 * 1024, windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'ignore']
  });
  if (result.error || result.status !== 0) throw new Error('REVIEW_PROVIDER_INVALID_REF');
  return result.stdout;
}

function pinScope(root, env, { commit, from, to }) {
  const resolve = ref => {
    if (!nonempty(ref) || ref.startsWith('-') || /[\0\r\n]/.test(ref)) throw new Error('REVIEW_PROVIDER_INVALID_REF');
    const value = git(root, env, ['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`]).trim();
    if (!revision(value)) throw new Error('REVIEW_PROVIDER_INVALID_REF');
    return value;
  };
  if (commit) return { mode: 'commit', commit: resolve(commit) };
  if (from) {
    const base = resolve(from), head = resolve(to || 'HEAD');
    const mergeBase = git(root, env, ['merge-base', base, head]).trim();
    if (!revision(mergeBase)) throw new Error('REVIEW_PROVIDER_INVALID_REF');
    return { mode: 'range', from: base, to: head, merge_base: mergeBase };
  }
  git(root, env, ['rev-parse', '--git-dir']);
  return { mode: 'workspace' };
}

function run(binary, args, root, env) {
  const result = spawnSync(binary, args, {
    cwd: root, env: reviewProviderEnvironment(env), encoding: 'utf8', input: '',
    timeout: 30000, maxBuffer: 4 * 1024 * 1024, windowsHide: true, shell: false
  });
  if (result.error || result.status !== 0) return { ok: false, error: result.error?.code || 'OCR_NONZERO_EXIT' };
  try { return { ok: true, value: parseContractJSON(result.stdout) }; }
  catch { return { ok: false, error: 'OCR_INVALID_JSON' }; }
}

function validPreview(value, scope, root) {
  if (value.mode !== scope.mode || !nonempty(value.repository)) return false;
  try { if (fs.realpathSync(value.repository) !== fs.realpathSync(root)) return false; } catch { return false; }
  for (const field of ['commit', 'from', 'to', 'merge_base']) if ((value[field] || undefined) !== scope[field]) return false;
  if (!Array.isArray(value.reviewable_files) || !Array.isArray(value.excluded_files)) return false;
  if (![value.total_files, value.reviewable_count, value.excluded_count, value.total_insertions, value.total_deletions].every(count)) return false;
  if (value.reviewable_count !== value.reviewable_files.length || value.excluded_count !== value.excluded_files.length
    || value.total_files !== value.reviewable_count + value.excluded_count) return false;
  const files = [...value.reviewable_files, ...value.excluded_files];
  if (files.some(file => !file || !safePath(file.path) || !nonempty(file.status) || !count(file.insertions) || !count(file.deletions))) return false;
  // OCR workspace mode can include a staged deletion and an untracked
  // recreation at the same path. Its inventory identity is (path, status).
  const identities = files.map(file => scope.mode === 'workspace' ? `${file.path}\0${file.status}` : file.path);
  if (new Set(identities).size !== files.length || value.excluded_files.some(file => !nonempty(file.exclude_reason))) return false;
  return true;
}

function validRules(value, paths) {
  if (!Array.isArray(value.groups) || !value.groups.length) return false;
  const files = [];
  const ids = new Set();
  for (const group of value.groups) {
    if (!group || !Number.isInteger(group.group_id) || group.group_id < 1 || ids.has(group.group_id)
      || !['custom', 'project', 'global', 'system'].includes(group.source) || !nonempty(group.pattern)
      || !nonempty(group.rule) || !Array.isArray(group.files) || !group.files.length || group.files.some(file => !safePath(file))) return false;
    ids.add(group.group_id); files.push(...group.files);
  }
  return files.length === paths.length && new Set(files).size === files.length && files.every(file => paths.includes(file));
}

function committedInventory(root, env, scope) {
  const common = ['--no-ext-diff', '--no-textconv', '--find-renames', '--name-only', '-z'];
  // OCR uses rename-aware diffs and compares merge commits to the first parent.
  const args = scope.mode === 'range' ? ['diff', ...common, scope.merge_base, scope.to, '--']
    : ['show', '--format=', '--diff-merges=first-parent', ...common, scope.commit, '--'];
  return new Set(git(root, env, args).split('\0').filter(Boolean));
}

export function runReviewProvider({ mode, root, env = process.env, commit, from, to, paths = [] }) {
  if (!['preview', 'rules'].includes(mode)) return { status: 'BLOCKED', error: 'REVIEW_PROVIDER_MODE_REQUIRED' };
  if (!Array.isArray(paths) || paths.some(file => !safePath(file)) || new Set(paths).size !== paths.length) return { status: 'BLOCKED', error: 'REVIEW_PROVIDER_INVALID_PATH' };
  if (mode === 'rules' && !paths.length) return { status: 'BLOCKED', error: 'REVIEW_PROVIDER_PATH_REQUIRED' };
  if (mode === 'preview' && paths.length) return { status: 'BLOCKED', error: 'REVIEW_PROVIDER_UNEXPECTED_PATH' };
  if ((commit && (from || to)) || (to && !from)) return { status: 'BLOCKED', error: 'REVIEW_PROVIDER_SCOPE_CONFLICT' };
  const resolved = resolveBinary(env);
  if (!resolved || resolved.error) return { status: 'BLOCKED', error: resolved?.error || 'OCR_NOT_INSTALLED' };
  let scope;
  try {
    root = fs.realpathSync(root === undefined ? resolveProjectRoot({ env })
      : resolveProjectRoot({ cwd: path.resolve(root), env: { ...env, AIB_PROJECT_ROOT: undefined } }));
    scope = pinScope(root, env, { commit, from, to });
  } catch (error) { return { status: 'BLOCKED', error: error.code || error.message }; }
  const refs = scope.mode === 'commit' ? ['--commit', scope.commit] : scope.mode === 'range' ? ['--from', scope.from, '--to', scope.to] : [];
  const args = ['delegate', mode === 'preview' ? 'preview' : 'rule', '--format', 'json', ...refs, ...(paths.length ? ['--', ...paths] : [])];
  const result = run(resolved, args, root, env);
  if (!result.ok) return { status: 'BLOCKED', binary: resolved, error: result.error };
  const value = result.value;
  if (value?.schema_version !== '1') return { status: 'BLOCKED', binary: resolved, error: 'OCR_UNSUPPORTED_SCHEMA' };
  if (mode === 'preview' ? !validPreview(value, scope, root) : !validRules(value, paths)) return { status: 'BLOCKED', binary: resolved, error: mode === 'preview' ? 'OCR_INVALID_PREVIEW' : 'OCR_INVALID_RULES' };
  let inventoryVerification = 'NOT_RUN';
  if (mode === 'preview' && scope.mode !== 'workspace') {
    try {
      const actual = committedInventory(root, env, scope), files = [...value.reviewable_files, ...value.excluded_files];
      if (actual.size !== files.length || files.some(file => !actual.has(file.path))) return { status: 'BLOCKED', binary: resolved, error: 'OCR_INCOMPLETE_GIT_INVENTORY' };
      inventoryVerification = 'PASS';
    } catch { return { status: 'BLOCKED', binary: resolved, error: 'OCR_GIT_INVENTORY_UNAVAILABLE' }; }
  }
  return { status: 'PASS', validationScope: 'provider-contract', inventoryVerification, provider: 'ocr', mode: 'delegation', binary: resolved, scope: { ...scope, repository: root }, result: value };
}

function main() {
  const args = process.argv.slice(2), options = { paths: [] };
  const known = new Set(['mode', 'root', 'commit', 'from', 'to', 'path']);
  for (let i = 0; i < args.length; i++) {
    const key = args[i].startsWith('--') ? args[i].slice(2) : '';
    const value = args[++i];
    if (!known.has(key) || !value || value.startsWith('--') || (key !== 'path' && Object.hasOwn(options, key))) throw new Error('REVIEW_PROVIDER_INVALID_OPTIONS');
    if (key === 'path') options.paths.push(value); else options[key] = value;
  }
  const result = runReviewProvider(options);
  console.log(JSON.stringify(result));
  process.exitCode = result.status === 'PASS' ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { main(); } catch (error) { console.log(JSON.stringify({ status: 'BLOCKED', error: error.code || error.message })); process.exitCode = 1; }
}
