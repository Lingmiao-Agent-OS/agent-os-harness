import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const DEFAULT_TIMEOUT_MS = 2500;
const DEFAULT_CAPTURE_TIMEOUT_MS = 5000;
const DEFAULT_RETRIES = 2;
const MAX_EVENT_BYTES = 20000;
const SECRET_REPLACEMENT = '[REDACTED]';

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function runGit(args, cwd) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8', timeout: 1200, windowsHide: true });
  return result.status === 0 ? String(result.stdout || '').trim() : '';
}

function canonicalRemote(value) {
  return String(value || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^ssh:\/\//i, '')
    .replace(/^git@/i, '')
    .replace(/^[^/]+@/, '')
    .replace(/:/, '/')
    .replace(/\.git(?:#.*)?$/i, '')
    .replace(/\/$/, '')
    .toLowerCase();
}

export function projectContext(cwd = process.cwd(), env = process.env) {
  const root = env.OCTOP_MEMORY_PROJECT_ROOT || runGit(['rev-parse', '--show-toplevel'], cwd) || cwd;
  const remote = canonicalRemote(env.OCTOP_MEMORY_REPOSITORY || runGit(['config', '--get', 'remote.origin.url'], root));
  const branch = env.OCTOP_MEMORY_BRANCH || runGit(['branch', '--show-current'], root);
  const stableKey = remote || `path:${path.resolve(root)}`;
  const stableId = sha256(stableKey).slice(0, 24);
  const projectId = env.OCTOP_MEMORY_PROJECT_ID || `project_${stableId}`;
  const namespace = env.OCTOP_MEMORY_NAMESPACE || `project_${stableId}`;
  return {
    root: path.resolve(root),
    remote,
    branch: branch || 'detached',
    projectId,
    namespace,
    stableId,
  };
}

function configCandidates(cwd, env) {
  const candidates = [];
  if (env.OCTOP_MEMORY_CONFIG) candidates.push(env.OCTOP_MEMORY_CONFIG);
  candidates.push(path.join(projectContext(cwd, env).root, '.octop-memory.json'));
  if (env.XDG_CONFIG_HOME) candidates.push(path.join(env.XDG_CONFIG_HOME, 'octop-memory', 'config.json'));
  candidates.push(path.join(os.homedir(), '.config', 'octop-memory', 'config.json'));
  candidates.push(path.join(os.homedir(), '.octop-memory', 'config.json'));
  return candidates;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

export function loadConfig(cwd = process.cwd(), env = process.env) {
  const file = configCandidates(cwd, env).map(readJson).find((value) => value && Object.keys(value).length) || {};
  const project = projectContext(cwd, env);
  const endpoint = env.OCTOP_MEMORY_MCP_URL || env.OCTOP_MEMORY_URL || file.url || file.endpoint || '';
  const apiUrl = env.OCTOP_MEMORY_API_URL || file.apiUrl || endpoint;
  const protocol = String(env.OCTOP_MEMORY_PROTOCOL || file.protocol || (env.OCTOP_MEMORY_API_URL || file.apiUrl ? 'rest' : 'mcp')).trim().toLowerCase();
  const token = (protocol === 'rest' ? env.OCTOP_MEMORY_API_TOKEN : env.OCTOP_MEMORY_MCP_TOKEN)
    || env.OCTOP_MEMORY_TOKEN || file.token || '';
  const tokenHeader = env.OCTOP_MEMORY_TOKEN_HEADER || file.tokenHeader || 'Authorization';
  const timeoutMs = Number(env.OCTOP_MEMORY_TIMEOUT_MS || file.timeoutMs || DEFAULT_TIMEOUT_MS);
  const captureTimeoutMs = Number(env.OCTOP_MEMORY_CAPTURE_TIMEOUT_MS || file.captureTimeoutMs || DEFAULT_CAPTURE_TIMEOUT_MS);
  const retries = Math.max(0, Math.min(Number(env.OCTOP_MEMORY_RETRIES ?? file.retries ?? DEFAULT_RETRIES), 4));
  const userId = env.OCTOP_MEMORY_USER_ID || env.OCTOP_MEMORY_USER || file.userId || '';
  const source = env.OCTOP_MEMORY_SOURCE || file.source || '';
  return {
    ...project,
    endpoint: String(endpoint).trim(),
    apiUrl: String(apiUrl).trim(),
    protocol,
    token: String(token),
    tokenHeader,
    timeoutMs: Number.isFinite(timeoutMs) ? Math.max(250, timeoutMs) : DEFAULT_TIMEOUT_MS,
    captureTimeoutMs: Number.isFinite(captureTimeoutMs) ? Math.max(500, captureTimeoutMs) : DEFAULT_CAPTURE_TIMEOUT_MS,
    retries: Number.isFinite(retries) ? retries : DEFAULT_RETRIES,
    userId,
    source,
    stateDir: env.OCTOP_MEMORY_STATE_DIR || file.stateDir || path.join(env.XDG_STATE_HOME || path.join(os.homedir(), '.local', 'state'), 'octop-memory'),
    crossProject: env.OCTOP_MEMORY_CROSS_PROJECT === '1' || file.crossProject === true,
    captureTool: env.OCTOP_MEMORY_CAPTURE_TOOL || file.captureTool || 'memory_capture',
    searchTool: env.OCTOP_MEMORY_SEARCH_TOOL || file.searchTool || 'memory_search',
    saveTool: env.OCTOP_MEMORY_SAVE_TOOL || file.saveTool || 'memory_save',
    getTool: env.OCTOP_MEMORY_GET_TOOL || file.getTool || 'memory_get',
  };
}

export function isConfigured(config) {
  if (config?.protocol && !['mcp', 'rest'].includes(config.protocol)) return false;
  const target = config?.protocol === 'rest' ? config?.apiUrl : config?.endpoint;
  return Boolean(target && config?.token);
}

function headers(config) {
  const result = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
  if (config.tokenHeader.toLowerCase() === 'authorization') result.Authorization = `Bearer ${config.token}`;
  else result[config.tokenHeader] = config.token;
  result['x-octop-client'] = `lingmiao-aib/${process.env.AIB_VERSION || 'unknown'}`;
  return result;
}

function parseResponse(text) {
  let payload = text;
  const dataLine = text.split('\n').find((line) => line.startsWith('data: '));
  if (dataLine) payload = dataLine.slice(6);
  try {
    const parsed = JSON.parse(payload.slice(payload.indexOf('{'), payload.lastIndexOf('}') + 1));
    const result = parsed.result || {};
    let detail = result.structuredContent || result;
    if ((!detail || typeof detail !== 'object') && Array.isArray(result.content)) {
      const textPart = result.content.find((part) => part && part.type === 'text')?.text || '';
      try { detail = JSON.parse(textPart); } catch { detail = { text: textPart }; }
    }
    return { parsed, detail: detail || {}, error: parsed.error?.message || '' };
  } catch {
    return { parsed: {}, detail: {}, error: text.slice(0, 300) };
  }
}

export async function rpc(config, method, params = {}, timeoutMs = config.timeoutMs) {
  let lastError = '';
  for (let attempt = 0; attempt <= config.retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(config.endpoint, {
        method: 'POST',
        headers: headers(config),
        body: JSON.stringify({ jsonrpc: '2.0', id: `${Date.now()}-${attempt}`, method, params }),
        signal: controller.signal,
      });
      const parsed = parseResponse(await response.text());
      if (response.ok && !parsed.parsed.error && !parsed.detail?.isError) {
        return { ok: true, status: response.status, detail: parsed.detail, raw: parsed.parsed };
      }
      lastError = parsed.error || `HTTP ${response.status}`;
      if (response.status >= 400 && response.status < 500) break;
    } catch (error) {
      lastError = error?.name === 'AbortError' ? `timeout after ${timeoutMs}ms` : String(error?.message || error);
    } finally {
      clearTimeout(timer);
    }
    if (attempt < config.retries) await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
  }
  return { ok: false, status: 0, detail: {}, error: lastError };
}

export async function callTool(config, name, args, timeoutMs = config.timeoutMs) {
  return rpc(config, 'tools/call', { name, arguments: args }, timeoutMs);
}

function restUrl(config, resource, query = {}) {
  const base = (config.apiUrl || config.endpoint).replace(/\/$/, '');
  const url = new URL(`${base}${resource}`);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  }
  return url;
}

async function restRequest(config, method, resource, body, query = {}, timeoutMs = config.timeoutMs) {
  let lastError = '';
  for (let attempt = 0; attempt <= config.retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(restUrl(config, resource, query), {
        method,
        headers: headers(config),
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
      const text = await response.text();
      let detail;
      try { detail = JSON.parse(text); } catch { /* HTTP success alone is not a valid acknowledgement. */ }
      const objectResponse = detail && typeof detail === 'object' && !Array.isArray(detail);
      if (response.ok) {
        if (!objectResponse || detail.error || detail.isError) {
          return { ok: false, status: response.status, detail: {}, error: 'invalid REST JSON response' };
        }
        return { ok: true, status: response.status, detail, raw: detail };
      }
      const reason = objectResponse ? detail.detail || detail.error : '';
      lastError = reason ? redact(typeof reason === 'string' ? reason : JSON.stringify(reason)).slice(0, 300) : `HTTP ${response.status}`;
      if (response.status >= 400 && response.status < 500) break;
    } catch (error) {
      lastError = error?.name === 'AbortError' ? `timeout after ${timeoutMs}ms` : String(error?.message || error);
    } finally {
      clearTimeout(timer);
    }
    if (attempt < config.retries) await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
  }
  return { ok: false, status: 0, detail: {}, error: lastError };
}

async function restCapture(config, args, timeoutMs) {
  const response = await restRequest(
    config,
    'POST',
    `/v1/projects/${encodeURIComponent(config.projectId)}/capture`,
    {
      session_id: args.session_id || 'unknown',
      thread_id: args.session_id || undefined,
      source: args.source,
      events: args.events.map((event) => ({
        event_id: event.event_id,
        event_type: event.event_type,
        content: event.content,
        payload: event.payload,
        timestamp_iso: event.occurred_at,
        role: event.event_type,
        source: event.source,
        session_id: event.session_id,
        author_id: event.user_id,
      })),
    },
    {},
    timeoutMs,
  );
  if (!response.ok) return response;
  const { job_id: jobId, status, accepted, duplicates } = response.detail;
  if (response.status !== 202 || status !== 'queued' || typeof jobId !== 'string' || !jobId.trim()
    || !Number.isInteger(accepted) || accepted < 0 || !Number.isInteger(duplicates) || duplicates < 0
    || accepted + duplicates !== args.events.length) {
    return { ok: false, status: response.status, detail: {}, error: 'invalid REST capture acknowledgement' };
  }
  return {
    ...response,
    detail: {
      ...response.detail,
      // The REST host returns counts, not per-event IDs. Only a complete durable
      // acknowledgement settles this batch; duplicates are not new captures.
      accepted_event_ids: [],
      accepted_count: accepted,
      settled_event_ids: args.events.map((event) => event.event_id),
      duplicate_count: duplicates,
      duplicates: [],
      queued: true,
    },
  };
}

async function restRecall(config, args, timeoutMs) {
  const response = await restRequest(
    config,
    'GET',
    `/v1/projects/${encodeURIComponent(config.projectId)}/recall`,
    undefined,
    { q: args.query, limit: args.max_results },
    timeoutMs,
  );
  if (!response.ok) return response;
  const snippets = Array.isArray(response.detail?.snippets) ? response.detail.snippets : [];
  if (snippets.some((item) => typeof item !== 'string' && (!item || typeof item !== 'object' || Array.isArray(item)))) {
    return { ok: false, status: response.status, detail: {}, error: 'invalid REST recall snippets' };
  }
  const hits = snippets.map((item, index) => {
    if (typeof item === 'string') return { id: `rest-${index}`, snippet: item, project_id: config.projectId };
    return {
      id: item.id || item.path || item.memory_id || `rest-${index}`,
      snippet: item.snippet || item.content || item.text || item.summary || '',
      source: item.source || item.source_file || item.path || '',
      occurred_at: item.occurred_at || item.created_at || '',
      project_id: item.project_id || config.projectId,
    };
  });
  if (!hits.length && response.detail?.rendered) {
    hits.push({ id: 'rest-rendered', snippet: response.detail.rendered, project_id: config.projectId });
  }
  return { ...response, detail: { ...response.detail, hits } };
}

async function restSave(config, input, timeoutMs) {
  return restRequest(
    config,
    'POST',
    `/v1/projects/${encodeURIComponent(config.projectId)}/save`,
    {
      content: redact(input.content),
      topic: redact(input.title || input.kind || ''),
      kind: input.kind || 'Decision',
      metadata: {
        source: input.source || config.source || 'explicit',
        session_id: input.sessionId || undefined,
        evidence: input.evidence ? redact(input.evidence) : undefined,
        user_id: config.userId || undefined,
      },
    },
    {},
    timeoutMs,
  );
}

async function restGet(config, locator, timeoutMs) {
  return restRequest(
    config,
    'GET',
    `/v1/projects/${encodeURIComponent(config.projectId)}/get`,
    undefined,
    { path: redact(locator) },
    timeoutMs,
  );
}

function boundedText(value) {
  return String(value || '').slice(0, MAX_EVENT_BYTES);
}

export function redact(value) {
  let text = String(value || '');
  text = text.replace(/-----BEGIN [^-]+ PRIVATE KEY-----[\s\S]*?-----END [^-]+ PRIVATE KEY-----/gi, SECRET_REPLACEMENT);
  text = text.replace(/\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9_]{20,}|xox[baprs]-[A-Za-z0-9-]{16,}|AKIA[0-9A-Z]{16})\b/g, SECRET_REPLACEMENT);
  text = text.replace(/(authorization\s*[:=]\s*bearer\s+)[^\s"']+/gi, `$1${SECRET_REPLACEMENT}`);
  text = text.replace(/((?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|secret)\s*[:=]\s*)[^\s"']+/gi, `$1${SECRET_REPLACEMENT}`);
  return boundedText(text);
}

function safeMeta(meta = {}) {
  const allowed = ['branch', 'worktree', 'tool', 'role', 'sidechain', 'source_file', 'project_hint'];
  return Object.fromEntries(allowed.filter((key) => meta[key] !== undefined && meta[key] !== null).map((key) => [key, redact(meta[key])]));
}

export function sanitizeEvent(event, config) {
  const content = redact(event.content);
  if (!content.trim() || content.includes('\u0000')) return null;
  if (content.includes('[octop memory search]') || content.includes('[octop-memory hook]')) return null;
  const eventType = String(event.event_type || event.type || 'assistant_message');
  if (!['user_message', 'assistant_message', 'tool_result', 'tool_call'].includes(eventType)) return null;
  const sessionId = String(event.session_id || '');
  const source = String(event.source || config.source || 'unknown');
  const stable = event.event_id || `${source}:${sessionId}:${event.offset ?? ''}:${eventType}:${sha256(content)}`;
  return {
    event_id: stable,
    event_type: eventType,
    content,
    occurred_at: event.occurred_at || new Date().toISOString(),
    source,
    session_id: sessionId,
    project_id: config.projectId,
    namespace: config.namespace,
    user_id: config.userId || undefined,
    payload: safeMeta({ ...event.payload, branch: event.payload?.branch || config.branch, worktree: path.basename(config.root || process.cwd()) }),
  };
}

function statePath(config) {
  return path.join(config.stateDir, `${config.stableId}.json`);
}

export function loadState(config) {
  const state = readJson(statePath(config));
  return {
    version: 1,
    pending: Array.isArray(state.pending) ? state.pending : [],
    sessions: state.sessions && typeof state.sessions === 'object' ? state.sessions : {},
    imported: state.imported && typeof state.imported === 'object' ? state.imported : {},
  };
}

export function saveState(config, state) {
  fs.mkdirSync(config.stateDir, { recursive: true, mode: 0o700 });
  const target = statePath(config);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify(state, null, 2), { mode: 0o600 });
  fs.renameSync(temp, target);
}

export function appendLog(config, message) {
  try {
    fs.mkdirSync(config.stateDir, { recursive: true, mode: 0o700 });
    fs.appendFileSync(path.join(config.stateDir, 'octop-memory.log'), `${new Date().toISOString()} ${message}\n`, { mode: 0o600 });
  } catch {
    // Diagnostics must never break a hook.
  }
}

function chunk(values, size) {
  const result = [];
  for (let index = 0; index < values.length; index += size) result.push(values.slice(index, index + size));
  return result;
}

export async function captureEvents(config, events, options = {}) {
  if (!isConfigured(config)) return { status: 'disabled', accepted: 0, queued: 0, error: 'not configured' };
  const state = loadState(config);
  const merged = new Map(state.pending.map((event) => [event.event_id, event]));
  for (const raw of events) {
    const event = sanitizeEvent(raw, config);
    if (event) merged.set(event.event_id, event);
  }
  state.pending = [...merged.values()];
  let accepted = 0;
  let error = '';
  const candidates = [];
  const batchSize = Math.max(1, Math.min(Number(options.batchSize || process.env.OCTOP_MEMORY_BATCH_SIZE || 50), 200));
  const groups = new Map();
  for (const event of state.pending) {
    const key = `${event.source || 'unknown'}\u0000${event.session_id || ''}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(event);
  }
  for (const group of groups.values()) {
    for (const batch of chunk(group, batchSize)) {
      const first = batch[0];
      const args = {
        project_id: config.projectId,
        namespace: config.namespace,
        user_id: config.userId || undefined,
        source: first.source,
        session_id: first.session_id || undefined,
        events: batch,
        idempotency_key: sha256(batch.map((event) => event.event_id).join('|')),
      };
      const response = config.protocol === 'rest'
        ? await restCapture(config, args, config.captureTimeoutMs)
        : await callTool(config, config.captureTool, args, config.captureTimeoutMs);
      if (!response.ok) {
        error = response.error || 'capture failed';
        break;
      }
      const acceptedIds = new Set((response.detail?.accepted_event_ids || batch.map((event) => event.event_id)).map(String));
      if (Array.isArray(response.detail?.candidates)) candidates.push(...response.detail.candidates);
      const settledIds = new Set([
        ...acceptedIds,
        ...(response.detail?.settled_event_ids || []).map(String),
        ...(response.detail?.duplicates || []).map(String),
        ...(response.detail?.skipped_event_ids || []).map(String),
      ]);
      state.pending = state.pending.filter((event) => !settledIds.has(event.event_id));
      accepted += config.protocol === 'rest' ? response.detail.accepted_count : acceptedIds.size;
      saveState(config, state);
    }
    if (error) break;
  }
  if (state.pending.length) saveState(config, state);
  return { status: error ? 'queued' : 'ok', accepted, queued: state.pending.length, error, candidates };
}

export async function recallMemory(config, query, options = {}) {
  if (!isConfigured(config)) return { status: 'disabled', hits: [], error: 'not configured' };
  const args = {
    project_id: config.projectId,
    namespace: config.namespace,
    user_id: config.userId || undefined,
    query: redact(query),
    max_results: Math.max(1, Math.min(Number(options.maxResults || 5), 20)),
    include_sources: true,
    cross_project: config.crossProject,
  };
  const response = config.protocol === 'rest'
    ? await restRecall(config, args, config.timeoutMs)
    : await callTool(config, config.searchTool, args, config.timeoutMs);
  if (!response.ok) return { status: 'error', hits: [], error: response.error || 'recall failed' };
  const rawHits = response.detail?.hits || response.detail?.memories || response.detail?.results || [];
  const seen = new Set();
  const hits = rawHits.filter((hit) => {
    const key = String(hit.id || hit.memory_id || hit.path || hit.snippet || hit.content || '');
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map((hit) => ({
    id: hit.id || hit.memory_id || hit.path || '',
    snippet: redact(hit.snippet || hit.content || hit.text || '').slice(0, 1200),
    source: hit.source || hit.source_file || '',
    occurred_at: hit.occurred_at || hit.created_at || '',
    project_id: hit.project_id || config.projectId,
  }));
  return { status: 'ok', hits };
}

export async function saveMemory(config, input) {
  if (!isConfigured(config)) return { status: 'disabled', error: 'not configured' };
  const response = config.protocol === 'rest'
    ? await restSave(config, input, config.captureTimeoutMs)
    : await callTool(config, config.saveTool, {
      project_id: config.projectId,
      namespace: config.namespace,
      user_id: config.userId || undefined,
      content: redact(input.content),
      kind: input.kind || 'Decision',
      title: redact(input.title || ''),
      source: input.source || config.source || 'explicit',
      session_id: input.sessionId || undefined,
      evidence: input.evidence ? redact(input.evidence) : undefined,
    }, config.captureTimeoutMs);
  return response.ok ? { status: 'ok', result: response.detail } : { status: 'error', error: response.error || 'save failed' };
}

export async function getMemory(config, locator) {
  if (!isConfigured(config)) return { status: 'disabled', error: 'not configured' };
  const response = config.protocol === 'rest'
    ? await restGet(config, locator, config.timeoutMs)
    : await callTool(config, config.getTool, {
      project_id: config.projectId,
      namespace: config.namespace,
      user_id: config.userId || undefined,
      locator: redact(locator),
      include_evidence: true,
    });
  return response.ok ? { status: 'ok', result: response.detail } : { status: 'error', error: response.error || 'get failed' };
}

export function sessionCursor(config, sessionId, transcriptPath) {
  const state = loadState(config);
  const cursor = state.sessions[sessionId];
  if (!cursor || cursor.path !== transcriptPath) return 0;
  return Number(cursor.offset || 0);
}

export function saveSessionCursor(config, sessionId, transcriptPath, offset) {
  const state = loadState(config);
  state.sessions[sessionId] = { path: transcriptPath, offset };
  saveState(config, state);
}

export function queueStatus(config) {
  const state = loadState(config);
  return { pending: state.pending.length, sessions: Object.keys(state.sessions).length, statePath: statePath(config) };
}

export { MAX_EVENT_BYTES };
