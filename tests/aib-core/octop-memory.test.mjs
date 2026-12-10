import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import {
  captureEvents,
  getMemory,
  recallMemory,
  saveMemory,
  sanitizeEvent,
} from '../../plugins/lingmiao-ai-bridge/providers/octop-memory/client.mjs';
import { parseTranscript } from '../../plugins/lingmiao-ai-bridge/providers/octop-memory/transcript.mjs';

function json(response, status, body) {
  response.writeHead(status, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
}

async function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-octop-e2e-'));
  const stateDir = path.join(root, 'state');
  const received = [];
  const events = new Map();
  const memories = new Map();
  let failCaptures = 0;
  let unauthorized = 0;
  const server = http.createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return json(response, 400, { error: { message: 'invalid json' } }); }
    received.push({ headers: request.headers, body });
    if (request.headers.authorization !== 'Bearer fixture-token') return json(response, 401, { error: { message: 'unauthorized' } });
    const args = body.params?.arguments || {};
    const name = body.params?.name;
    if (name === 'memory_capture') {
      if (failCaptures > 0) {
        failCaptures -= 1;
        return json(response, 503, { error: { message: 'temporary fixture outage' } });
      }
      if (args.project_id !== 'project-a' || args.namespace !== 'namespace-a' || args.user_id !== 'member-a') {
        unauthorized += 1;
        return json(response, 403, { error: { message: 'project scope denied' } });
      }
      const accepted = [];
      const duplicates = [];
      for (const event of args.events || []) {
        if (events.has(event.event_id)) duplicates.push(event.event_id);
        else { events.set(event.event_id, event); accepted.push(event.event_id); }
      }
      return json(response, 200, { result: { structuredContent: {
        accepted_event_ids: accepted,
        duplicates,
        candidates: accepted.length ? [{ id: 'candidate-1', model: 'fixture-model', source_event_ids: accepted, confidence: 0.99 }] : [],
      } } });
    }
    if (name === 'memory_search') {
      if (args.project_id !== 'project-a' || args.namespace !== 'namespace-a' || args.user_id !== 'member-a' || args.cross_project === true) {
        unauthorized += 1;
        return json(response, 403, { error: { message: 'search scope denied' } });
      }
      const query = String(args.query || '').toLowerCase();
      const hits = [...events.values()].filter((event) => event.content.toLowerCase().includes(query) || query.includes('deployment')).map((event) => ({
        id: `memory-${event.event_id}`,
        snippet: event.content,
        source: event.source,
        occurred_at: event.occurred_at,
        project_id: event.project_id,
      }));
      return json(response, 200, { result: { structuredContent: { hits } } });
    }
    if (name === 'memory_save') {
      if (args.project_id !== 'project-a' || args.namespace !== 'namespace-a' || args.user_id !== 'member-a') {
        unauthorized += 1;
        return json(response, 403, { error: { message: 'save scope denied' } });
      }
      const id = 'saved-1';
      memories.set(id, { ...args, id, extracted: { model: 'fixture-model', confidence: 0.98 } });
      return json(response, 200, { result: { structuredContent: { memory_id: id, extracted: memories.get(id).extracted } } });
    }
    if (name === 'memory_get') {
      if (args.project_id !== 'project-a' || args.namespace !== 'namespace-a' || args.user_id !== 'member-a') {
        unauthorized += 1;
        return json(response, 403, { error: { message: 'get scope denied' } });
      }
      const record = memories.get(args.locator);
      return record ? json(response, 200, { result: { structuredContent: record } }) : json(response, 404, { error: { message: 'memory not found' } });
    }
    return json(response, 404, { error: { message: `unknown tool ${name}` } });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    fs.rmSync(root, { recursive: true, force: true });
  });
  const config = {
    endpoint: `http://127.0.0.1:${server.address().port}`,
    token: 'fixture-token',
    tokenHeader: 'Authorization',
    timeoutMs: 500,
    captureTimeoutMs: 500,
    retries: 2,
    projectId: 'project-a',
    namespace: 'namespace-a',
    userId: 'member-a',
    source: 'fixture',
    stateDir,
    crossProject: false,
    captureTool: 'memory_capture',
    searchTool: 'memory_search',
    saveTool: 'memory_save',
    getTool: 'memory_get',
  };
  return { config, received, events, memories, setFailCaptures: (value) => { failCaptures = value; }, getUnauthorized: () => unauthorized };
}

function event(id, content) {
  return {
    event_id: id,
    event_type: 'user_message',
    content,
    occurred_at: '2026-11-21T00:00:00.000Z',
    source: 'claude-code',
    session_id: 'session-a',
    payload: { branch: 'main' },
  };
}

test('Octop Memory MCP fixture passes capture retry, idempotency, recall, save/get and model extraction', async (t) => {
  const f = await fixture(t);
  f.setFailCaptures(1);
  const first = await captureEvents(f.config, [event('event-1', '中央记忆部署方案'), event('event-2', '保留项目权限隔离')]);
  assert.equal(first.status, 'ok');
  assert.equal(first.accepted, 2);
  assert.equal(first.queued, 0);
  assert.equal(first.candidates[0].model, 'fixture-model');
  assert.equal(f.received.filter((request) => request.body.params?.name === 'memory_capture').length, 2, 'network failure is retried');
  assert.equal(f.received[0].headers.authorization, 'Bearer fixture-token');

  const duplicate = await captureEvents(f.config, [event('event-1', '中央记忆部署方案')]);
  assert.equal(duplicate.status, 'ok');
  assert.equal(duplicate.accepted, 0);
  assert.equal(duplicate.queued, 0);

  const recalled = await recallMemory(f.config, '部署方案');
  assert.equal(recalled.status, 'ok');
  assert.equal(recalled.hits.length, 1);
  assert.equal(recalled.hits[0].project_id, 'project-a');

  const saved = await saveMemory(f.config, {
    content: '服务端提炼出的长期决策',
    title: '中央记忆',
    kind: 'Decision',
    evidence: 'event-1',
  });
  assert.equal(saved.status, 'ok');
  assert.equal(saved.result.extracted.model, 'fixture-model');
  const loaded = await getMemory(f.config, 'saved-1');
  assert.equal(loaded.status, 'ok');
  assert.equal(loaded.result.content, '服务端提炼出的长期决策');
});

test('Octop Memory keeps failed capture queued and drains it on the next retry', async (t) => {
  const f = await fixture(t);
  f.setFailCaptures(3);
  const queued = await captureEvents(f.config, [event('event-retry', '稍后重试的事件')]);
  assert.equal(queued.status, 'queued');
  assert.equal(queued.accepted, 0);
  assert.equal(queued.queued, 1);
  f.setFailCaptures(0);
  const drained = await captureEvents(f.config, []);
  assert.equal(drained.status, 'ok');
  assert.equal(drained.accepted, 1);
  assert.equal(drained.queued, 0);
});

test('Octop Memory enforces project scope at the client boundary and redacts secrets', async (t) => {
  const f = await fixture(t);
  const sanitized = sanitizeEvent({
    event_type: 'user_message',
    content: 'token=sk-1234567890123456 password=secret-value',
    source: 'claude-code',
    session_id: 'session-a',
  }, f.config);
  assert.equal(sanitized.content.includes('sk-1234567890123456'), false);
  assert.equal(sanitized.content.includes('secret-value'), false);
  const unauthorized = await recallMemory({ ...f.config, projectId: 'project-b', namespace: 'namespace-b' }, 'deployment');
  assert.equal(unauthorized.status, 'error');
  assert.equal(f.getUnauthorized(), 1);
});

test('Claude Code and Codex transcript parsing supports incremental offsets used by history import', () => {
  const claude = Buffer.from([
    JSON.stringify({ type: 'user', uuid: 'u1', message: { content: '先讨论部署' } }),
    JSON.stringify({ type: 'assistant', uuid: 'a1', message: { content: [{ type: 'text', text: '给出方案' }] } }),
    '',
  ].join('\n'));
  const first = parseTranscript(claude, { source: 'claude-code', sessionId: 'cc-1' });
  assert.equal(first.events.length, 2);
  assert.equal(first.partialBytes, 0);
  const codex = Buffer.from([
    JSON.stringify({ payload: { type: 'user_message', id: 'u1', content: '执行验证' } }),
    JSON.stringify({ payload: { type: 'agent_message', id: 'a1', content: '验证完成' } }),
    '',
  ].join('\n'));
  const second = parseTranscript(codex, { source: 'codex', sessionId: 'cx-1' });
  assert.equal(second.events.length, 2);
  assert.equal(second.events[0].event_type, 'user_message');
  assert.equal(second.events[1].event_type, 'assistant_message');
});

test('history import page keeps network and upload actions explicit', () => {
  const file = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/providers/octop-memory/import.html');
  const source = fs.readFileSync(file, 'utf8');
  assert.match(source, /Mock（不访问网络）/);
  assert.match(source, /选择文件/);
  assert.match(source, /选择目录/);
  assert.match(source, /memory_capture/);
  assert.match(source, /localStorage/);
  assert.doesNotMatch(source, /自动上传/);
});
