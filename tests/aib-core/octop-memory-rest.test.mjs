import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import { captureEvents, getMemory, isConfigured, loadConfig, loadState, recallMemory, saveMemory } from '../../plugins/lingmiao-ai-bridge/providers/octop-memory/client.mjs';

function json(response, status, body) {
  response.writeHead(status, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
}

async function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-octop-rest-'));
  const seen = new Set();
  const requests = [];
  let captureReplies = [];
  let recallResult = { rendered: 'REST memory result', snippets: [{ id: 'm1', snippet: 'REST memory result', project_id: 'project-rest' }] };
  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    let raw = '';
    for await (const chunk of request) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};
    requests.push({ url, method: request.method, headers: request.headers, body });
    if (request.headers.authorization !== 'Bearer rest-token') return json(response, 401, { detail: 'unauthorized' });
    if (url.pathname.endsWith('/capture')) {
      if (captureReplies.length) {
        const reply = captureReplies.shift();
        if ('raw' in reply) {
          response.writeHead(reply.status, { 'content-type': 'text/html' });
          return response.end(reply.raw);
        }
        return json(response, reply.status, reply.body);
      }
      let accepted = 0;
      let duplicates = 0;
      for (const event of body.events || []) {
        if (seen.has(event.event_id)) duplicates += 1;
        else { seen.add(event.event_id); accepted += 1; }
      }
      return json(response, 202, { job_id: 'job-1', status: 'queued', accepted, duplicates });
    }
    if (url.pathname.endsWith('/recall')) return json(response, 200, recallResult);
    if (url.pathname.endsWith('/save')) return json(response, 200, { id: 'saved-1', content: body.content });
    if (url.pathname.endsWith('/get')) return json(response, 200, { id: url.searchParams.get('path'), content: 'saved content' });
    return json(response, 404, { detail: 'not found' });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); fs.rmSync(root, { recursive: true, force: true }); });
  const config = {
    protocol: 'rest',
    apiUrl: 'http://127.0.0.1:' + server.address().port + '/',
    endpoint: '',
    token: 'rest-token',
    tokenHeader: 'Authorization',
    timeoutMs: 500,
    captureTimeoutMs: 500,
    retries: 0,
    projectId: 'project-rest',
    namespace: 'project-rest',
    userId: 'member-rest',
    source: 'fixture',
    stateDir: path.join(root, 'state'),
    root,
    stableId: 'project-rest',
    crossProject: false,
    captureTool: 'memory_capture',
    searchTool: 'memory_search',
    saveTool: 'memory_save',
    getTool: 'memory_get',
  };
  return {
    root, config, seen, requests,
    setCaptureReplies(value) { captureReplies = value; },
    setRecallResult(value) { recallResult = value; },
  };
}

function event(id = 'event-rest') {
  return {
    event_id: id,
    event_type: 'user_message',
    content: 'REST capture password=fixture-secret',
    source: 'claude-code',
    session_id: 'session-rest',
    occurred_at: '2026-11-22T00:00:00.000Z',
  };
}

test('REST host adapter maps capture, recall, save and get to project-scoped requests', async (t) => {
  const f = await fixture(t);
  const captured = await captureEvents(f.config, [event()]);
  assert.equal(captured.status, 'ok');
  assert.equal(captured.accepted, 1);
  assert.equal(f.seen.has('event-rest'), true);
  assert.equal(f.requests[0].url.pathname, '/v1/projects/project-rest/capture');
  assert.equal(f.requests[0].method, 'POST');
  assert.equal(f.requests[0].body.events[0].timestamp_iso, '2026-11-22T00:00:00.000Z');
  assert.equal(f.requests[0].body.events[0].author_id, 'member-rest');
  assert.equal(f.requests[0].body.events[0].content.includes('fixture-secret'), false);
  assert.equal((await recallMemory(f.config, 'REST ? & /')).hits[0].id, 'm1');
  assert.equal(f.requests[1].url.searchParams.get('q'), 'REST ? & /');
  assert.equal((await saveMemory(f.config, { content: 'saved content', kind: 'Decision', title: 'REST' })).result.id, 'saved-1');
  assert.equal(f.requests[2].body.topic, 'REST');
  assert.equal((await getMemory(f.config, 'path/a b?c=d')).result.content, 'saved content');
  assert.equal(f.requests[3].url.searchParams.get('path'), 'path/a b?c=d');
});

test('REST capture settles mixed and fully duplicate batches without counting duplicates as new events', async (t) => {
  const f = await fixture(t);
  assert.equal((await captureEvents(f.config, [event('first')])).accepted, 1);
  const mixed = await captureEvents(f.config, [event('first'), event('second')]);
  assert.equal(mixed.status, 'ok');
  assert.equal(mixed.accepted, 1);
  assert.equal(mixed.queued, 0);
  const duplicate = await captureEvents(f.config, [event('first'), event('second')]);
  assert.equal(duplicate.status, 'ok');
  assert.equal(duplicate.accepted, 0);
  assert.equal(duplicate.queued, 0);
  assert.equal(loadState(f.config).pending.length, 0);
});

test('REST capture retries transient errors and retains exhausted failures for the next call', async (t) => {
  const f = await fixture(t);
  f.config.retries = 1;
  f.setCaptureReplies([{ status: 503, body: { error: 'temporary outage' } }]);
  assert.equal((await captureEvents(f.config, [event('first')])).status, 'ok');
  assert.equal(f.requests.length, 2);
  f.setCaptureReplies([
    { status: 503, body: { error: 'temporary outage' } },
    { status: 503, body: { error: 'temporary outage' } },
  ]);
  const failed = await captureEvents(f.config, [event('second')]);
  assert.equal(failed.status, 'queued');
  assert.equal(failed.queued, 1);
  assert.equal(loadState(f.config).pending[0].event_id, 'second');
  const retried = await captureEvents(f.config, []);
  assert.equal(retried.accepted, 1);
  assert.equal(retried.queued, 0);
});

test('REST authentication failures do not retry and preserve capture events', async (t) => {
  const f = await fixture(t);
  f.config.token = 'invalid-fixture-token';
  f.config.retries = 2;
  const result = await captureEvents(f.config, [event()]);
  assert.equal(result.status, 'queued');
  assert.equal(result.queued, 1);
  assert.equal(f.requests.length, 1);
  assert.equal((await recallMemory(f.config, 'REST')).status, 'error');
  assert.equal((await saveMemory(f.config, { content: 'saved content' })).status, 'error');
  assert.equal((await getMemory(f.config, 'saved-1')).status, 'error');
});

test('REST capture rejects missing, partial or malformed acknowledgements without advancing the queue', async (t) => {
  const f = await fixture(t);
  const valid = { job_id: 'job-1', status: 'queued', accepted: 1, duplicates: 0 };
  const replies = [
    { status: 200, raw: '<html>not an API response</html>' },
    { status: 202, body: null },
    { status: 202, body: {} },
    { status: 200, body: valid },
    { status: 202, body: { ...valid, accepted: 0 } },
    { status: 202, body: { ...valid, duplicates: 1 } },
    { status: 202, body: { ...valid, accepted: '1' } },
    { status: 202, body: { ...valid, job_id: '' } },
    { status: 202, body: { ...valid, status: 'failed' } },
  ];
  for (const reply of replies) {
    f.setCaptureReplies([reply]);
    const result = await captureEvents(f.config, [event()]);
    assert.equal(result.status, 'queued', JSON.stringify(reply));
    assert.equal(result.accepted, 0);
    assert.equal(result.queued, 1);
    assert.equal(loadState(f.config).pending[0].event_id, 'event-rest');
  }
  const recovered = await captureEvents(f.config, []);
  assert.equal(recovered.accepted, 1);
  assert.equal(recovered.queued, 0);
});

test('REST recall returns a controlled error for malformed snippets', async (t) => {
  const f = await fixture(t);
  f.setRecallResult({ rendered: 'fixture', snippets: [null] });
  assert.equal((await recallMemory(f.config, 'REST')).status, 'error');
  f.setRecallResult({ rendered: 'rendered-only fixture', snippets: [] });
  assert.equal((await recallMemory(f.config, 'REST')).hits[0].snippet, 'rendered-only fixture');
});

test('configuration chooses credentials for the selected protocol and never reuses the other protocol token', async (t) => {
  const f = await fixture(t);
  fs.writeFileSync(path.join(f.root, '.octop-memory.json'), JSON.stringify({ protocol: 'mcp' }));
  const common = {
    OCTOP_MEMORY_PROJECT_ROOT: f.root,
    OCTOP_MEMORY_MCP_URL: 'https://mcp.example.invalid',
    OCTOP_MEMORY_API_URL: 'https://rest.example.invalid',
    OCTOP_MEMORY_MCP_TOKEN: 'mcp-fixture',
    OCTOP_MEMORY_API_TOKEN: 'rest-fixture',
    OCTOP_MEMORY_TOKEN: 'shared-fixture',
  };
  assert.equal(loadConfig(f.root, { ...common, OCTOP_MEMORY_PROTOCOL: ' REST ' }).token, 'rest-fixture');
  assert.equal(loadConfig(f.root, { ...common, OCTOP_MEMORY_PROTOCOL: 'mcp' }).token, 'mcp-fixture');
  assert.equal(loadConfig(f.root, { ...common, OCTOP_MEMORY_PROTOCOL: 'rest', OCTOP_MEMORY_API_TOKEN: '' }).token, 'shared-fixture');
  assert.equal(isConfigured(loadConfig(f.root, { ...common, OCTOP_MEMORY_PROTOCOL: 'rest', OCTOP_MEMORY_API_TOKEN: '', OCTOP_MEMORY_TOKEN: '' })), false);
  assert.equal(isConfigured(loadConfig(f.root, { ...common, OCTOP_MEMORY_PROTOCOL: 'mcp', OCTOP_MEMORY_MCP_TOKEN: '', OCTOP_MEMORY_TOKEN: '' })), false);
  assert.equal(isConfigured(loadConfig(f.root, { ...common, OCTOP_MEMORY_PROTOCOL: 'unsupported' })), false);
});
