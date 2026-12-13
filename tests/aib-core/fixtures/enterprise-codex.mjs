// Opt-in integration with Codex's experimental stdio protocol. Never use a
// personal profile, workspace, external model, MCP service or real credential.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { CONTRACT, planEnterpriseRuntime } from '../../../plugins/lingmiao-ai-bridge/contracts/enterprise/enterprise-runtime.mjs';

const version = 'codex-cli 0.172.0-alpha.2';
const model = 'gpt-5.4';

function tls(options) {
  const run = (...args) => execFileSync('openssl', args, { ...options, stdio: 'ignore' });
  const req = ['req', '-newkey', 'rsa:2048', '-nodes'];
  run(...req, '-x509', '-days', '1', '-keyout', 'ca.key', '-out', 'ca.crt', '-subj', '/CN=fixture',
    '-addext', 'basicConstraints=critical,CA:TRUE', '-addext', 'keyUsage=critical,keyCertSign,cRLSign');
  run(...req, '-new', '-keyout', 'server.key', '-out', 'server.csr', '-subj', '/CN=localhost');
  writeFileSync(join(options.cwd, 'server.ext'), 'subjectAltName=IP:127.0.0.1\nbasicConstraints=CA:FALSE\nextendedKeyUsage=serverAuth\n');
  run('x509', '-req', '-in', 'server.csr', '-CA', 'ca.crt', '-CAkey', 'ca.key',
    '-CAcreateserial', '-out', 'server.crt', '-days', '1', '-extfile', 'server.ext');
  return { key: readFileSync(join(options.cwd, 'server.key')), cert: readFileSync(join(options.cwd, 'server.crt')) };
}

function respond(res) {
  const item = { type: 'message', id: 'msg_fixture', role: 'assistant', status: 'completed',
    content: [{ type: 'output_text', text: 'fixture-ok', annotations: [] }] };
  const response = { id: 'resp_fixture', object: 'response', status: 'completed', model, output: [item],
    usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } };
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  const events = [
    { type: 'response.created', response: { ...response, status: 'in_progress', output: [] } },
    { type: 'response.output_item.added', output_index: 0, item: { ...item, status: 'in_progress', content: [] } },
    { type: 'response.output_text.delta', item_id: item.id, output_index: 0, content_index: 0, delta: 'fixture-ok' },
    { type: 'response.output_item.done', output_index: 0, item },
    { type: 'response.completed', response }
  ];
  events.forEach((event, sequence_number) => {
    res.write('event: ' + event.type + '\ndata: ' + JSON.stringify({ ...event, sequence_number }) + '\n\n');
  });
  res.end();
}

function mcpResult(request) {
  switch (request.method) {
    case 'initialize':
      return { protocolVersion: request.params.protocolVersion, capabilities: { tools: {} },
        serverInfo: { name: 'fixture', version: '1.0' } };
    case 'tools/list':
      return { tools: [{ name: 'local_echo', description: 'Fixture only', inputSchema: { type: 'object' } }] };
    case 'tools/call':
      if (request.params.name === 'local_echo') return { content: [{ type: 'text', text: 'local-ok' }] };
  }
  throw new Error('Unexpected MCP request');
}

function configArgs(obj, prefix = '') {
  return Object.entries(obj).flatMap(([key, value]) => typeof value === 'object'
    ? configArgs(value, prefix + key + '.') : ['-c', prefix + key + '=' + JSON.stringify(value)]);
}

async function exercise(options, config, crossed, leaked) {
  const args = ['app-server', '--stdio', '-c', 'analytics.enabled=false', '-c', 'sandbox_mode="read-only"',
    ...configArgs(config)];
  if (crossed) args.push('-c', 'model_providers.agentos.stream_max_retries=0',
    '-c', 'model_providers.agentos.request_max_retries=0');
  const child = spawn('codex', args, options);
  const closed = once(child, 'close');
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  let stderr = '', stdout = '', replied = false;
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stderr.on('data', chunk => { stderr += chunk; });
  const send = (method, params, id) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params, id }) + '\n');
  async function receive(id) {
    for (;;) {
      const next = await lines.next();
      assert.ok(!next.done, 'Codex stopped before the expected event');
      assert.ok(!leaked(next.value), 'Credential in stdout');
      let msg;
      try { msg = JSON.parse(next.value); } catch { throw new Error('Invalid app-server message'); }
      if (msg.method === 'item/completed' && msg.params.item.type === 'agentMessage')
        replied = msg.params.item.text === 'fixture-ok';
      if (msg.method === 'turn/completed') return msg.params.turn;
      if (id && msg.id === id) {
        assert.ok(!msg.error, 'app-server RPC failed at step ' + id);
        return msg.result;
      }
    }
  }
  try {
    send('initialize', { clientInfo: { name: 'fixture', version: '1' }, capabilities: { experimentalApi: true } }, 1);
    await receive(1);
    send('initialized', {});
    send('mcpServerStatus/list', { detail: 'toolsAndAuthOnly', serverName: 'agentos' }, 2);
    const { data } = await receive(2);
    assert.equal(Boolean(data[0]?.tools?.local_echo), !crossed);
    send('thread/start', { environments: [], ephemeral: true, model, modelProvider: 'agentos',
      allowProviderModelFallback: false, sandbox: 'read-only' }, 3);
    const session = await receive(3);
    assert.ok(session.modelProvider === 'agentos');
    const threadId = session.thread.id;
    send('turn/start', { threadId, environments: [], input: [{ type: 'text', text: 'Reply without using tools.' }] }, 4);
    await receive(4);
    const turn = await receive();
    assert.ok(turn.status === (crossed ? 'failed' : 'completed'));
    assert.equal(replied, !crossed);
    if (crossed) assert.ok(turn.error?.codexErrorInfo?.httpConnectionFailed?.httpStatusCode === 403);
    else {
      send('mcpServer/tool/call', { threadId, server: 'agentos', tool: 'local_echo', arguments: {} }, 5);
      const result = await receive(5);
      assert.ok(result.content?.[0]?.text === 'local-ok');
    }
  } finally {
    child.stdin.end();
    const timer = setTimeout(() => child.kill('SIGKILL'), 2000);
    await closed;
    clearTimeout(timer);
    assert.ok(!leaked(stdout) && !leaked(stderr), 'Credential in child output');
  }
}

for (const crossed of [false, true]) {
  test(crossed ? 'Both fixture endpoints reject swapped credentials' : 'Codex uses separate Responses and MCP credentials', async t => {
    const cwd = mkdtempSync(join(tmpdir(), 'aib-codex-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const env = { PATH: process.env.PATH, HOME: cwd, CODEX_HOME: cwd };
    const options = { cwd, env, timeout: 25000, killSignal: 'SIGKILL' };
    const actual = execFileSync('codex', ['--version'], { ...options, stdio: ['ignore', 'pipe', 'ignore'] });
    assert.ok(actual.toString().trim() === version, 'This opt-in fixture requires ' + version);
    const modelToken = randomUUID(), mcpToken = randomUUID();
    const leaked = value => value.includes(modelToken) || value.includes(mcpToken);
    const seen = new Set();
    const server = createServer(tls(options), async (req, res) => {
      try {
        let body = '';
        for await (const chunk of req) body += chunk;
        const mcp = req.url === '/mcp/magpie/hub';
        assert.ok(mcp || req.url === '/v1/responses');
        assert.ok(!leaked(body));
        const request = JSON.parse(body || '{}');
        if (!mcp) assert.ok(req.method === 'POST' && request.model === model);
        // Each endpoint accepts exactly its own credential, independent of the test case.
        const method = mcp ? request.method : 'responses';
        if (req.headers.authorization !== 'Bearer ' + (mcp ? mcpToken : modelToken)) {
          assert.ok(req.headers.authorization === 'Bearer ' + (mcp ? modelToken : mcpToken));
          seen.add('denied:' + method);
          return res.writeHead(403, { 'content-type': 'application/json' })
            .end(JSON.stringify({ error: { type: 'permission_error', message: 'Rejected' } }));
        }
        seen.add(method);
        if (!mcp) return respond(res);
        if (req.method === 'GET') return res.writeHead(405).end();
        if (request.id === undefined) return res.writeHead(202).end();
        const result = mcpResult(request);
        res.writeHead(200, { 'content-type': 'application/json' })
          .end(JSON.stringify({ jsonrpc: '2.0', id: request.id, result }));
      } catch {
        seen.add('invalid');
        res.writeHead(400).end();
      }
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => { server.close(); server.closeAllConnections(); });
    const trustedOrigin = 'https://127.0.0.1:' + server.address().port;
    const { config, credentialEnv } = planEnterpriseRuntime({ mode: 'enterprise', host: 'codex',
      executionScope: 'isolated-session', trustedOrigin, existingServers: {}, existingProviders: {},
      profile: { contract: CONTRACT, model, mcp: true } });
    assert.ok(config.model_providers.agentos.base_url === trustedOrigin + '/v1');
    assert.ok(config.mcp_servers.agentos.url === trustedOrigin + '/mcp/magpie/hub');
    env.CODEX_CA_CERTIFICATE = env.SSL_CERT_FILE = join(cwd, 'ca.crt');
    env[credentialEnv.model] = crossed ? mcpToken : modelToken;
    env[credentialEnv.mcp] = crossed ? modelToken : mcpToken;
    await exercise(options, config, crossed, leaked);
    assert.ok(!seen.has('invalid'));
    for (const method of ['initialize', 'responses']) {
      assert.equal(seen.has(method), !crossed);
      assert.equal(seen.has('denied:' + method), crossed);
    }
    assert.equal(seen.has('tools/list'), !crossed);
    assert.equal(seen.has('tools/call'), !crossed);
  });
}
