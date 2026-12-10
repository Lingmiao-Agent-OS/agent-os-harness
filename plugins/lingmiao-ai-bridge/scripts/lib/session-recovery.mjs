import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { readRuntimeJSON, redactText, redactValue } from './handoff-state.mjs';
import { spawnSync } from 'node:child_process';
import { projectGitEnvironment, runtimePath, resolveProjectRoot } from './project-storage.mjs';

const DEFAULT_MAX_BYTES = 96 * 1024 * 1024;
const DEFAULT_MAX_LINES = 500_000;
const DEFAULT_MAX_CANDIDATES = 80;
const SESSION_EXTENSIONS = new Set(['.jsonl', '.ndjson', '.json', '.log']);
const PROJECT_KEYS = new Set([
  'cwd', 'workdir', 'working_directory', 'workingDirectory', 'project', 'projectPath',
  'projectRoot', 'project_root', 'workspace', 'workspacePath', 'workspace_path',
  'repo', 'repoPath', 'repo_path', 'gitRoot', 'git_root', 'worktree', 'worktreePath',
  'worktree_path',
]);
const SESSION_KEYS = new Set(['sessionId', 'session_id', 'conversationId', 'conversation_id', 'threadId', 'thread_id']);
const TIMESTAMP_KEYS = new Set(['timestamp', 'time', 'createdAt', 'created_at', 'updatedAt', 'updated_at', 'ts', 'date']);
const TYPE_KEYS = new Set(['type', 'event', 'eventType', 'event_type', 'kind', 'role']);


const object = value => value && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' ? value : null;
const cleanPath = value => typeof value === 'string' && value.trim() ? value.trim() : null;
const posix = value => value.split(path.sep).join('/');
const normalizePath = value => {
  try { return fs.realpathSync.native(value); } catch { return path.resolve(value); }
};

function limit(value, max = 500) {
  if (typeof value !== 'string') return null;
  const safe = redact(value).replace(/\s+/g, ' ').trim();
  if (!safe) return null;
  return safe.length > max ? `${safe.slice(0, max - 1)}…` : safe;
}

function redact(value) { return redactText(value); }

function boundedNumber(value, fallback, maximum) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.min(Math.floor(number), maximum) : fallback;
}

function pathList(value, separator = path.delimiter) {
  if (typeof value !== 'string') return [];
  return value.split(separator).map(item => item.trim()).filter(Boolean);
}

function hostName(host, env = process.env) {
  const value = String(host || env.AIB_HOST || '').toLowerCase();
  return ['claude', 'codex', 'cursor'].includes(value) ? value : 'unknown';
}

function homeDirectory(env = process.env) {
  return env.HOME || env.USERPROFILE || os.homedir();
}

function defaultRoots(host, env) {
  const home = homeDirectory(env);
  const roots = [];
  const add = value => { if (value) roots.push(path.resolve(value)); };
  for (const value of [
    env.AIB_SESSION_LOG_DIR,
    ...pathList(env.AIB_SESSION_LOG_DIRS),
    env.AIB_SESSION_LOG_ROOT,
  ]) add(value);
  const configs = host === 'claude' ? [['claude', env.CLAUDE_CONFIG_DIR || path.join(home, '.claude')]]
    : host === 'codex' ? [['codex', env.CODEX_HOME || path.join(home, '.codex')]]
      : host === 'cursor' ? [['cursor', env.CURSOR_CONFIG_DIR || path.join(home, '.cursor')]]
        : [['claude', env.CLAUDE_CONFIG_DIR || path.join(home, '.claude')],
          ['codex', env.CODEX_HOME || path.join(home, '.codex')],
          ['cursor', env.CURSOR_CONFIG_DIR || path.join(home, '.cursor')]];
  for (const [name, config] of configs) {
    for (const child of name === 'claude'
      ? ['projects', 'sessions', 'transcripts']
      : name === 'codex' ? ['sessions', 'history', 'logs'] : ['projects', 'sessions', 'logs']) add(path.join(config, child));
  }
  return [...new Set(roots)];
}

function inferHost(file, selectedHost, records = [], env = process.env) {
  if (records.some(record => record.type === 'session_meta' && object(record.payload) && typeof record.payload.id === 'string')) return 'codex';
  const value = file.replaceAll('\\', '/').toLowerCase();
  for (const [name, config] of [
    ['claude', env.CLAUDE_CONFIG_DIR], ['codex', env.CODEX_HOME], ['cursor', env.CURSOR_CONFIG_DIR],
  ]) {
    if (config && inside(normalizePath(config), normalizePath(file))) return name;
    if (value.includes('/.' + name + '/')) return name;
  }
  return selectedHost;
}

function explicitPaths(env) {
  return [
    env.AIB_SESSION_LOG_PATH,
    ...pathList(env.AIB_SESSION_LOG_PATHS),
    env.AIB_SESSION_LOG,
  ].filter(value => typeof value === 'string' && value.trim()).map(value => path.resolve(value.trim()));
}

function safeRealPath(file) {
  let current = path.resolve(file);
  const suffix = [];
  while (!fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    suffix.unshift(path.basename(current));
    current = parent;
  }
  let real;
  try { real = fs.realpathSync.native(current); } catch { return null; }
  return path.join(real, ...suffix);
}

function inside(root, file) {
  const relative = path.relative(root, file);
  return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

function noSymlinkFile(file) {
  try {
    const absolute = path.resolve(file);
    const parsed = path.parse(absolute);
    let current = parsed.root;
    for (const part of absolute.slice(parsed.root.length).split(path.sep).filter(Boolean)) {
      current = path.join(current, part);
      const stat = fs.lstatSync(current);
      if (stat.isSymbolicLink()) return false;
    }
    return fs.lstatSync(absolute).isFile();
  } catch { return false; }
}

function walk(directory, { maxFiles, maxDepth, files = [], depth = 0 } = {}) {
  if (files.length >= maxFiles || depth > maxDepth) return files;
  let entries;
  try { entries = fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => b.name.localeCompare(a.name)); } catch { return files; }
  for (const entry of entries) {
    if (files.length >= maxFiles) break;
    if (entry.isSymbolicLink()) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(file, { maxFiles, maxDepth, files, depth: depth + 1 });
    else if (entry.isFile() && SESSION_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) files.push(file);
  }
  return files;
}

function gitRootFor(candidate, env) {
  const result = spawnSync('git', ['-C', candidate, 'rev-parse', '--show-toplevel'], {
    cwd: candidate, env: projectGitEnvironment(env), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 2500, shell: false,
  });
  if (result.status !== 0) return null;
  const value = result.stdout?.replace(/\r?\n$/, '');
  return value ? normalizePath(value) : null;
}

function projectSlug(root) {
  const value = normalizePath(root).replace(/^[A-Za-z]:[\\/]/, '').replace(/[\\/]+/g, '-').replace(/[^A-Za-z0-9._-]/g, '-');
  return `-${value.replace(/^-+/, '')}`.toLowerCase();
}

function extractPrimitiveValues(value, keys, output = [], depth = 0) {
  if (depth > 8 || output.length >= 80 || value === null || value === undefined) return output;
  if (Array.isArray(value)) {
    for (const item of value) extractPrimitiveValues(item, keys, output, depth + 1);
    return output;
  }
  if (!object(value)) return output;
  for (const [key, child] of Object.entries(value)) {
    if (keys.has(key)) {
      if (typeof child === 'string' || typeof child === 'number') output.push({ key, value: String(child) });
      else if (object(child)) extractPrimitiveValues(child, keys, output, depth + 1);
    }
    if (object(child) || Array.isArray(child)) extractPrimitiveValues(child, keys, output, depth + 1);
  }
  return output;
}

function firstValue(record, keys) {
  return extractPrimitiveValues(record, keys, [])[0]?.value || null;
}

function timestampValue(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const millis = value < 1e12 ? value * 1000 : value;
    const date = new Date(millis);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  if (typeof value !== 'string' || !value.trim()) return null;
  const numeric = Number(value);
  if (Number.isFinite(numeric) && /^\d+(?:\.\d+)?$/.test(value.trim())) return timestampValue(numeric);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

// Only host envelope metadata may prove session/project identity. Tool
// arguments, tool output, and arbitrary nested messages are never authority.
function metadataObjects(record) {
  const values = [record];
  if (['session_meta', 'session_start', 'session', 'turn_context'].includes(record.type) && object(record.payload)) values.push(record.payload);
  return values;
}

function metadataValues(record, keys) {
  return metadataObjects(record).flatMap(value => Object.entries(value)
    .filter(([key, child]) => keys.has(key) && (typeof child === 'string' || typeof child === 'number'))
    .map(([key, value]) => ({ key, value: String(value) })));
}

function recordTimestamp(record) {
  for (const { value } of metadataValues(record, TIMESTAMP_KEYS)) {
    const parsed = timestampValue(value);
    if (parsed) return parsed;
  }
  return null;
}

function recordSessionIds(record) {
  const ids = metadataValues(record, SESSION_KEYS).map(item => item.value);
  if (record.type === 'session_meta' && typeof record.payload?.id === 'string') ids.push(record.payload.id);
  return [...new Set(ids.filter(value => /^[A-Za-z0-9._:-]{1,160}$/.test(value)))];
}

function recordSessionId(record) {
  const ids = recordSessionIds(record);
  return ids.length === 1 ? ids[0] : null;
}

function recordProjectPaths(record) {
  return [...new Set(metadataValues(record, PROJECT_KEYS)
    .map(item => item.value).filter(value => value && path.isAbsolute(value) && !value.includes('\0'))
    .map(value => path.resolve(value)))];
}

function metadataFromRecords(records) {
  const projectPaths = [...new Set(records.flatMap(recordProjectPaths))];
  const sessionIds = [...new Set(records.flatMap(recordSessionIds))];
  const timestamps = records.map(recordTimestamp).filter(Boolean).sort();
  return { projectPaths, sessionIds, timestamps };
}

const fileIdentity = stat => [stat.dev, stat.ino, stat.size, stat.mtimeMs, stat.ctimeMs].join(':');

function openSessionFile(file) {
  if (!noSymlinkFile(file)) throw new Error('UNSAFE_OR_MISSING_FILE');
  const before = fs.lstatSync(file);
  const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || fileIdentity(stat) !== fileIdentity(before)) throw new Error('SESSION_SOURCE_CHANGED');
    return { fd, stat };
  } catch (error) { fs.closeSync(fd); throw error; }
}

function sourceUnchanged(file, fd, stat) {
  try {
    return noSymlinkFile(file) && fileIdentity(fs.fstatSync(fd)) === fileIdentity(stat)
      && fileIdentity(fs.lstatSync(file)) === fileIdentity(stat);
  } catch { return false; }
}

function parseLine(line, records) {
  if (!line.trim()) return true;
  try {
    const parsed = JSON.parse(line);
    if (Array.isArray(parsed)) records.push(...parsed.filter(object));
    else if (object(parsed)) records.push(parsed);
    else return false;
    return true;
  } catch { return false; }
}

function inspectFile(file, { maxBytes = 256 * 1024, maxLines = 256 } = {}) {
  const records = [];
  let fd;
  try {
    const opened = openSessionFile(file); fd = opened.fd;
    const size = Math.min(opened.stat.size, maxBytes);
    const buffer = Buffer.alloc(size);
    let bytesRead = 0;
    while (bytesRead < size) {
      const count = fs.readSync(fd, buffer, bytesRead, size - bytesRead, bytesRead);
      if (!count) break;
      bytesRead += count;
    }
    const limited = bytesRead < opened.stat.size;
    const complete = limited ? buffer.subarray(0, bytesRead).lastIndexOf(10) + 1 : bytesRead;
    const lines = buffer.subarray(0, complete).toString('utf8').split(/\r?\n/);
    if (lines.at(-1) === '') lines.pop();
    let malformedLines = 0;
    for (const line of lines.slice(0, maxLines)) if (!parseLine(line, records)) malformedLines++;
    if (!sourceUnchanged(file, fd, opened.stat)) throw new Error('SESSION_SOURCE_CHANGED');
    return { records, malformedLines, bytesRead, linesRead: Math.min(lines.length, maxLines), truncated: limited || lines.length > maxLines, errors: [] };
  } catch {
    return { records: [], malformedLines: 0, bytesRead: 0, linesRead: 0, truncated: false, errors: ['SESSION_PREVIEW_UNAVAILABLE'] };
  } finally { if (fd !== undefined) fs.closeSync(fd); }
}

function projectMatch({ root, file, metadata, host, env = process.env }) {
  const projectRoot = normalizePath(root);
  const expectedGit = gitRootFor(projectRoot, env);
  const paths = metadata.projectPaths.map(normalizePath);
  const matching = [], outside = [];
  for (const value of paths) {
    const gitRoot = gitRootFor(value, env);
    // Explicit subprojects stay isolated even when they share the outer Git root.
    if (inside(projectRoot, value) && (!gitRoot || gitRoot === expectedGit)) matching.push(value);
    else outside.push(value);
  }
  if (outside.length) return { status: 'rejected', reason: matching.length ? 'CONTRADICTORY_PROJECT_METADATA' : 'PROJECT_OR_WORKTREE_MISMATCH', paths: [] };
  if (matching.length) return { status: 'confirmed', reason: 'LOG_PROJECT_PATH_MATCH', paths: matching.slice(0, 10) };
  const parent = path.basename(path.dirname(file)).toLowerCase();
  if (host === 'claude' && [projectSlug(projectRoot), projectSlug(projectRoot).replace(/^-/, '')].includes(parent)) {
    return { status: 'inferred', reason: 'CLAUDE_PROJECT_SLUG_MATCH', paths: [] };
  }
  return { status: 'unknown', reason: 'NO_PROJECT_METADATA', paths: [] };
}

function scopedRecords(records, metadata, id) {
  if (!id) return [];
  // Codex rollout files declare the session once in session_meta. Inherit
  // that header only for a single-ID file; an aggregate must tag each record.
  const inherit = metadata.sessionIds.length === 1 && records[0]?.type === 'session_meta'
    && recordSessionId(records[0]) === id;
  return records.filter(record => {
    const ids = recordSessionIds(record);
    return ids.length === 1 && ids[0] === id || inherit && ids.length === 0;
  });
}

function candidateId(file, metadata) {
  if (metadata.sessionIds.length === 1) return metadata.sessionIds[0];
  const base = path.basename(file).replace(/\.(?:jsonl|ndjson|json|log)$/i, '');
  const uuid = base.match(/[0-9a-f]{8,}(?:-[0-9a-f-]{4,})?/i)?.[0];
  return uuid || base;
}

function candidateSortKey(candidate) {
  return candidate.timeRange?.end || candidate.mtime || '';
}

function uniqueFiles(files) {
  return [...new Map(files.map(file => [normalizePath(file), file])).values()];
}

export function discoverSessionCandidates({ root, host, env = process.env, maxCandidates = DEFAULT_MAX_CANDIDATES } = {}) {
  const projectRoot = resolveProjectRoot({ root, env });
  const selectedHost = hostName(host, env);
  maxCandidates = boundedNumber(maxCandidates, DEFAULT_MAX_CANDIDATES, DEFAULT_MAX_CANDIDATES);
  const explicit = explicitPaths(env).slice(0, maxCandidates);
  const explicitSet = new Set(explicit.map(normalizePath));
  const roots = defaultRoots(selectedHost, env);
  const files = uniqueFiles([...explicit, ...roots.flatMap(directory => walk(directory, { maxFiles: maxCandidates * 8, maxDepth: 5 }))])
    .flatMap(file => {
      try {
        if (!noSymlinkFile(file)) return [];
        return [{ file, stat: fs.statSync(file), explicit: explicitSet.has(normalizePath(file)) }];
      } catch { return []; }
    })
    .sort((a, b) => Number(b.explicit) - Number(a.explicit) || b.stat.mtimeMs - a.stat.mtimeMs)
    .slice(0, maxCandidates);
  const discovered = [];
  for (const { file, stat } of files) {
    const canonical = safeRealPath(file);
    if (!canonical || canonical !== normalizePath(file)) continue;
    const inspected = inspectFile(file);
    if (inspected.errors.length) continue;
    const metadata = metadataFromRecords(inspected.records);
    const candidateHost = inferHost(file, selectedHost, inspected.records, env);
    const match = projectMatch({ root: projectRoot, file, metadata, host: candidateHost, env });
    const sessionMatches = metadata.sessionIds.slice(0, 80).map(sessionId => ({
      sessionId,
      projectMatch: projectMatch({ root: projectRoot, file, metadata: metadataFromRecords(scopedRecords(inspected.records, metadata, sessionId)), host: candidateHost, env }),
    }));
    const mtime = stat.mtime.toISOString();
    discovered.push({
      id: candidateId(file, metadata), sessionId: metadata.sessionIds.length === 1 ? metadata.sessionIds[0] : null,
      sessionIds: metadata.sessionIds, sessionMatches,
      host: candidateHost, path: canonical, format: path.extname(file).toLowerCase().replace('.', '') || 'text',
      bytes: stat.size, mtime, timeRange: {
        start: metadata.timestamps[0] || null, end: metadata.timestamps.at(-1) || null,
        confidence: metadata.timestamps.length >= 2 ? 'confirmed' : metadata.timestamps.length === 1 ? 'inferred' : 'unknown',
      },
      projectMatch: match,
      preview: { parsedLines: inspected.records.length, bytesRead: inspected.bytesRead, malformedLines: inspected.malformedLines, truncated: inspected.truncated },
    });
  }
  return discovered.sort((a, b) => candidateSortKey(b).localeCompare(candidateSortKey(a)));
}

export function selectSessionCandidate(candidates, { sessionId, logPath, excludeSessionId } = {}) {
  const matchFor = candidate => sessionId
    ? candidate.sessionMatches?.find(item => item.sessionId === sessionId)?.projectMatch || candidate.projectMatch
    : candidate.projectMatch;
  const eligible = candidate => matchFor(candidate).status !== 'rejected';
  const identifies = candidate => candidate.sessionId === sessionId || candidate.sessionIds?.includes(sessionId);
  if (logPath) {
    const target = path.resolve(logPath);
    const selected = candidates.find(candidate => path.resolve(candidate.path) === target);
    if (!selected || !eligible(selected)) return { selected: null, selectedBy: 'path', reason: 'PATH_NOT_FOUND_OR_MISMATCH' };
    if (sessionId && !identifies(selected) && !selected.preview?.truncated) return { selected: null, selectedBy: 'path', reason: 'PATH_SESSION_MISMATCH' };
    if (!sessionId && selected.sessionIds?.length > 1) return { selected: null, selectedBy: 'path', reason: 'SESSION_SELECTION_REQUIRED' };
    return { selected, selectedBy: 'path', reason: 'EXPLICIT_PATH' };
  }
  if (sessionId) {
    const matches = candidates.filter(candidate => identifies(candidate) && eligible(candidate));
    if (matches.length !== 1) return { selected: null, selectedBy: 'session', reason: matches.length ? 'AMBIGUOUS_SESSION_PATH' : 'SESSION_NOT_FOUND_OR_MISMATCH' };
    return { selected: matches[0], selectedBy: 'session', reason: 'EXPLICIT_SESSION' };
  }
  const confirmed = candidates.filter(candidate => candidate.projectMatch.status === 'confirmed'
    && candidate.sessionId && candidate.sessionIds?.length === 1 && candidate.sessionId !== excludeSessionId);
  if (confirmed.length) return { selected: confirmed[0], selectedBy: 'latest-confirmed', reason: 'LATEST_CONFIRMED_PROJECT_MATCH' };
  return { selected: null, selectedBy: 'none', reason: 'NO_SAFE_PROJECT_MATCH' };
}

function messageText(record) {
  const values = [];
  const add = value => {
    if (typeof value === 'string') values.push(value);
    else if (Array.isArray(value)) for (const item of value) {
      if (typeof item === 'string') values.push(item);
      else if (object(item) && typeof item.text === 'string') values.push(item.text);
    }
  };
  add(record.content); add(record.text); add(record.prompt); add(record.message?.content); add(record.payload?.content); add(record.payload?.message); add(record.payload?.text);
  return values.map(value => limit(value, 700)).filter(Boolean)[0] || null;
}

function eventType(record) {
  return String(record.type === 'response_item' || record.type === 'event_msg'
    ? record.payload?.type || record.type
    : record.type || record.event || record.eventType || record.role || 'unknown').toLowerCase();
}

function roleOf(record, type) {
  if (record.isSidechain || record.sidechain || record.is_sidechain) return null;
  if (Array.isArray(record.message?.content) && record.message.content.some(item => item?.type === 'tool_result' || item?.type === 'tool_use')) return 'tool';
  if (/tool|function_call/.test(type)) return 'tool';
  const role = record.role || record.message?.role || (record.type === 'response_item' ? record.payload?.role : null);
  if (['user', 'assistant', 'system', 'tool'].includes(role)) return role;
  if (/^(user|human|prompt|user_message|user_prompt)$/.test(type)) return 'user';
  if (/^(assistant|agent|model|assistant_message|agent_message)$/.test(type)) return 'assistant';
  return null;
}

function collectToolNames(record) {
  return extractPrimitiveValues(record, new Set(['name', 'tool', 'toolName', 'tool_name']))
    .map(item => limit(item.value, 120)).filter(Boolean).filter(value => !/^user|assistant|system$/i.test(value));
}

function collectFiles(record) {
  return extractPrimitiveValues(record, new Set(['file_path', 'filePath', 'path', 'target_file', 'notebook_path']))
    .map(item => cleanPath(item.value)).filter(value => value && !value.startsWith('http'))
    .map(value => limit(value, 300));
}

function classifyFacts({ records, metadata, root, candidate }) {
  const confirmed = [];
  const inferred = [];
  const unknown = [];
  const push = (bucket, field, value, source) => bucket.push({ field, value, source });
  if (metadata.sessionIds.length === 1) push(confirmed, 'sessionId', metadata.sessionIds[0], 'session log metadata');
  else push(unknown, 'sessionId', null, metadata.sessionIds.length ? 'multiple session ids' : 'session id absent');
  if (candidate.projectMatch.status === 'confirmed') push(confirmed, 'projectRoot', normalizePath(root), candidate.projectMatch.reason);
  else if (candidate.projectMatch.status === 'inferred') push(inferred, 'projectRoot', normalizePath(root), candidate.projectMatch.reason);
  else push(unknown, 'projectRoot', null, candidate.projectMatch.reason);
  const userMessages = records.map((record, index) => ({ record, index, type: eventType(record), role: roleOf(record, eventType(record)), value: messageText(record) })).filter(item => item.role === 'user' && item.value);
  if (userMessages.length) {
    push(confirmed, 'userGoal', userMessages[0].value, `log event ${userMessages[0].index + 1}`);
    if (userMessages.length > 1) push(confirmed, 'latestUserRequest', userMessages.at(-1).value, `log event ${userMessages.at(-1).index + 1}`);
  } else push(unknown, 'userGoal', null, 'no parseable user message');
  const branches = [...new Set(records.flatMap(record => metadataValues(record, new Set(['gitBranch', 'git_branch', 'branch'])).concat(metadataObjects(record).flatMap(value => typeof value.git?.branch === 'string' ? [{value:value.git.branch}] : []))
    .map(item => item.value).filter(Boolean)))];
  const branch = branches[0] || null;
  if (branch) push(confirmed, 'branch', limit(branch, 200), 'session log metadata');
  else push(unknown, 'branch', null, 'branch absent from log');
  const commits = [...new Set(records.flatMap(record => metadataValues(record, new Set(['commit', 'commitSha', 'commit_sha', 'sha'])).concat(metadataObjects(record).flatMap(value => typeof value.git?.commit_hash === 'string' ? [{value:value.git.commit_hash}] : []))
    .map(item => item.value).filter(value => /^[0-9a-f]{7,40}$/i.test(value))))];
  if (commits.length) push(confirmed, 'commits', commits, 'session log metadata');
  else push(unknown, 'commits', [], 'no commit metadata');
  const tools = [...new Set(records.flatMap(collectToolNames))];
  if (tools.length) push(confirmed, 'tools', tools.slice(0, 40), 'session events');
  else push(unknown, 'tools', [], 'no tool calls');
  return { confirmed, inferred, unknown };
}

function nextStepFromRecords(records) {
  const latestUser = records.findLast(record => roleOf(record, eventType(record)) === 'user' && messageText(record));
  if (latestUser) return { action: '核对恢复报告中的最后用户目标、当前 Git 与正式任务，再选择下一步', route: 'aib:go', status: 'inferred', confidence: 'inferred', source: 'last user event' };
  return { action: '查看恢复证据并确认下一步', route: 'aib:go', status: 'unknown', confidence: 'unknown', reason: 'NO_ACTION_SIGNAL' };
}

export async function parseSessionLog(file, { root, host, env = process.env, candidate, sessionId, maxBytes = DEFAULT_MAX_BYTES, maxLines = DEFAULT_MAX_LINES } = {}) {
  // Validate the caller's original path before realpath can erase a symlink.
  const target = path.resolve(file);
  maxBytes = boundedNumber(maxBytes, DEFAULT_MAX_BYTES, DEFAULT_MAX_BYTES);
  maxLines = boundedNumber(maxLines, DEFAULT_MAX_LINES, DEFAULT_MAX_LINES);
  let opened;
  try { opened = openSessionFile(target); }
  catch { return { status: 'BLOCKED', error: 'UNSAFE_OR_MISSING_FILE', source: { path: target } }; }
  const { fd, stat } = opened;
  const allRecords = [];
  const errors = [];
  const digest = createHash('sha256');
  let bytesRead = 0, linesRead = 0, malformedLines = 0, truncated = stat.size > maxBytes, changed = false, readFailed = false;
  // Read bounded byte chunks from the inspected descriptor, including CRLF
  // and a final complete JSON line without LF. Never accumulate an unbounded line.
  let fragments = [], lineBytes = 0;
  const maxLineBytes = 4 * 1024 * 1024;
  const acceptLine = () => {
    if (linesRead >= maxLines) { truncated = true; return false; }
    linesRead++;
    const line = Buffer.concat(fragments, lineBytes).toString('utf8');
    if (!parseLine(line, allRecords)) {
      malformedLines++;
      if (errors.length < 20) errors.push({ line: linesRead, error: 'MALFORMED_SESSION_RECORD' });
    }
    fragments = []; lineBytes = 0;
    return true;
  };
  try {
    const limit = Math.min(stat.size, maxBytes);
    const buffer = Buffer.alloc(Math.min(64 * 1024, Math.max(1, limit)));
    let stopped = false;
    while (bytesRead < limit && !stopped) {
      const count = fs.readSync(fd, buffer, 0, Math.min(buffer.length, limit - bytesRead), bytesRead);
      if (!count) break;
      const chunk = buffer.subarray(0, count);
      digest.update(chunk);
      bytesRead += count;
      let from = 0;
      while (from < count) {
        const lf = chunk.indexOf(10, from);
        const to = lf < 0 ? count : lf;
        const length = to - from;
        if (lineBytes + length > maxLineBytes) { truncated = true; stopped = true; break; }
        if (length) { fragments.push(Buffer.from(chunk.subarray(from, to))); lineBytes += length; }
        if (lf >= 0 && !acceptLine()) { stopped = true; break; }
        from = lf < 0 ? count : lf + 1;
      }
    }
    if (!stopped && bytesRead === stat.size && lineBytes) acceptLine();
  } catch {
    readFailed = true; errors.push({ error: 'SESSION_READ_FAILED' });
  } finally {
    changed = !sourceUnchanged(target, fd, stat);
    try { fs.closeSync(fd); } catch { readFailed = true; }
  }
  truncated ||= bytesRead !== stat.size;
  const allMetadata = metadataFromRecords(allRecords);
  const selectedSessionId = sessionId || (allMetadata.sessionIds.length === 1 ? allMetadata.sessionIds[0] : null);
  const records = scopedRecords(allRecords, allMetadata, selectedSessionId);
  const metadata = metadataFromRecords(records);
  const actualHost = inferHost(target, hostName(host, env), allRecords, env);
  const match = projectMatch({ root, file: target, metadata, host: actualHost, env });
  const source = {
    host: actualHost, path: target, format: path.extname(target).toLowerCase().replace('.', '') || 'text',
    sessionId: selectedSessionId && metadata.sessionIds.includes(selectedSessionId) ? selectedSessionId : null,
    selection: candidate?.selectedBy || null, projectMatch: match, bytes: stat.size, bytesRead, linesRead, truncated,
    digest: !truncated && !changed && !readFailed ? digest.digest('hex') : null, parser: 'aib-session-recovery/v2',
  };
  const reason = changed ? 'SESSION_SOURCE_CHANGED' : readFailed ? 'SESSION_READ_FAILED' : truncated ? 'SESSION_READ_LIMIT'
    : !selectedSessionId ? 'SESSION_SELECTION_REQUIRED' : allRecords.some(record => { const ids = recordSessionIds(record); return ids.length > 1 && ids.includes(selectedSessionId); }) ? 'CONTRADICTORY_SESSION_METADATA'
    : !records.length || metadata.sessionIds.length !== 1 ? 'SESSION_NOT_FOUND_OR_AMBIGUOUS'
    : match.status !== 'confirmed' ? match.reason : null;
  const status = reason ? 'BLOCKED' : 'PASS';
  const timestamps = reason ? [] : records.map(recordTimestamp).filter(Boolean).sort();
  const timeRange = {
    start: timestamps[0] || null, end: timestamps.at(-1) || null,
    confidence: timestamps.length >= 2 ? 'confirmed' : timestamps.length === 1 ? 'inferred' : 'unknown',
    startConfidence: timestamps.length ? 'confirmed' : 'unknown',
    endConfidence: timestamps.length ? 'confirmed' : 'unknown',
    durationMs: timestamps.length >= 2 ? Date.parse(timestamps.at(-1)) - Date.parse(timestamps[0]) : null,
  };
  const facts = reason ? { confirmed: [], inferred: [], unknown: [{ field: 'session', value: null, source: reason }] }
    : classifyFacts({ records, metadata, root, candidate: { projectMatch: match } });
  const eventSummary = reason ? [] : records.map((record, index) => ({ index: index + 1, type: eventType(record), role: roleOf(record, eventType(record)), timestamp: recordTimestamp(record), tools: collectToolNames(record).slice(0, 10), files: collectFiles(record).slice(0, 10), hasText: Boolean(messageText(record)) }));
  if (reason) errors.push({ error: reason });
  return redactValue({
    status, source, timeRange, confidence: facts,
    nextStep: status === 'PASS' ? nextStepFromRecords(records) : { status: 'unknown', confidence: 'unknown', reason },
    summary: {
      eventCount: eventSummary.length, userMessages: eventSummary.filter(item => item.role === 'user').length,
      assistantMessages: eventSummary.filter(item => item.role === 'assistant').length,
      toolEvents: eventSummary.filter(item => item.role === 'tool' || item.type.includes('tool')).length,
      files: [...new Set(eventSummary.flatMap(item => item.files))].slice(0, 80),
      errors: eventSummary.filter(item => /error|fail|exception|denied|timeout/i.test(item.type)).length,
    },
    events: eventSummary.slice(-200),
    parse: { malformedLines, errors, truncated, bytesRead, linesRead },
    rawLog: { preserved: true, modified: false },
  });
}

export function checkpointPointer({ handoffFile, recovery, mode, binding, now = new Date() }) {
  return {
    route: 'aib:go',
    action: recovery?.nextStep?.action || '查看交接报告并确认下一步',
    status: recovery?.nextStep?.status || 'unknown',
    handoff: handoffFile, mode,
    sourceSession: recovery?.source?.sessionId || null,
    confidence: recovery?.nextStep?.confidence || 'unknown',
    resume: 'review-required', binding,
    updatedAt: now.toISOString(),
  };
}

export function updateCheckpoint(root, pointer, { now = new Date(), expectedDigest } = {}) {
  let file;
  try { file = runtimePath(root, 'checkpoint.json'); } catch { return { status: 'BLOCKED', reason: 'UNSAFE_CHECKPOINT_FILE' }; }
  const relative = path.relative(root, file);
  let before;
  try { before = readRuntimeJSON(file); }
  catch { return { status: 'BLOCKED', file: relative, reason: 'CHECKPOINT_READ_FAILED' }; }
  if (expectedDigest !== undefined && before.digest !== expectedDigest) return { status: 'BLOCKED', file: relative, reason: 'CHECKPOINT_CHANGED_CONCURRENTLY' };
  const checkpoint = before.value || { schema: 'aib/checkpoint/v1', createdAt: now.toISOString(), projectRoot: normalizePath(root) };
  if (!object(checkpoint) || (checkpoint.projectRoot && (typeof checkpoint.projectRoot !== 'string' || normalizePath(checkpoint.projectRoot) !== normalizePath(root)))) {
    return { status: 'BLOCKED', file: relative, reason: 'CHECKPOINT_PROJECT_MISMATCH' };
  }
  const previous = object(checkpoint.nextStep) ? checkpoint.nextStep : null;
  // Replaying the same pointer must not advance history.
  if (previous && JSON.stringify(previous) === JSON.stringify(pointer)) return { status: 'PASS', file: relative, previous, pointer, changed: false };
  const history = Array.isArray(checkpoint.nextStepHistory) ? checkpoint.nextStepHistory.slice(-19) : [];
  if (previous) history.push(previous);
  checkpoint.nextStep = pointer;
  checkpoint.nextStepHistory = history;
  checkpoint.updatedAt = now.toISOString();
  const temp = file + '.' + process.pid + '.' + Date.now() + '.tmp';
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    const fd = fs.openSync(temp, 'wx', before.mode || 0o600);
    try { fs.writeFileSync(fd, JSON.stringify(checkpoint, null, 2) + '\n'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    if (readRuntimeJSON(file).digest !== before.digest) return { status: 'BLOCKED', file: relative, reason: 'CHECKPOINT_CHANGED_CONCURRENTLY' };
    fs.renameSync(temp, file);
    return { status: 'PASS', file: relative, previous, pointer, changed: true };
  } catch {
    return { status: 'BLOCKED', file: relative, reason: 'CHECKPOINT_WRITE_FAILED' };
  } finally {
    try { fs.unlinkSync(temp); } catch { /* own temporary file only */ }
  }
}

export { DEFAULT_MAX_BYTES, DEFAULT_MAX_LINES };
