// Explicit opt-in only. Uses synthetic credentials, a loopback TLS fixture and
// empty homes. No enterprise data, project plugins or real model requests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile as execFileCallback } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'node:https';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CONTRACT, planEnterpriseRuntime } from '../../../plugins/lingmiao-ai-bridge/contracts/enterprise/enterprise-runtime.mjs';

const execFile = promisify(execFileCallback);

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'aib-native-'));
  t.after(() => rmSync(cwd, { force: true, recursive: true }));
  return {
    cwd, timeout: 30000,
    env: { HOME: cwd, PATH: process.env.PATH, CODEX_HOME: cwd,
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', DISABLE_AUTOUPDATER: '1' }
  };
}

function plan(host, trustedOrigin) {
  return planEnterpriseRuntime({
    mode: 'enterprise', host, executionScope: 'isolated-session', trustedOrigin,
    existingServers: {}, existingProviders: {},
    profile: { contract: CONTRACT, model: host === 'claude' ? 'claude-sonnet-4-6' : 'gpt-5.4', mcp: true }
  });
}

test('Codex CLI accepts the runtime overlay and resolves the dedicated MCP reference', async t => {
  const options = fixture(t);
  const origin = 'https://127.0.0.1:8443';
  const { config } = plan('codex', origin);
  const args = [];
  function flatten(obj, prefix = '') {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'object') flatten(v, prefix + k + '.');
      else args.push('-c', prefix + k + '=' + JSON.stringify(v));
    }
  }
  flatten(config);
  const { stdout } = await execFile('codex', [...args, 'mcp', 'get', 'agentos', '--json'], options);
  const { enabled, transport } = JSON.parse(stdout);
  assert.equal(enabled, true);
  assert.equal(transport.url, origin + '/mcp/magpie/hub');
  assert.equal(transport.bearer_token_env_var, 'AGENTOS_MCP_TOKEN');
});

function answerModel(res, request) {
  const message = { id: 'msg_fixture', type: 'message', role: 'assistant', model: request.model,
    content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 2, output_tokens: 1 } };
  if (!request.stream) {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ...message, content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn' }));
    return;
  }
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  for (const event of [
    { type: 'message_start', message },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'ok' } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 1 } },
    { type: 'message_stop' }
  ]) res.write('event: ' + event.type + '\ndata: ' + JSON.stringify(event) + '\n\n');
  res.end();
}

test('Claude Code sends different credentials for model and MCP over TLS', async t => {
  const options = fixture(t);
  const key = join(options.cwd, 'tls.key');
  const cert = join(options.cwd, 'tls.crt');
  await execFile('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-days', '1', '-nodes',
    '-keyout', key, '-out', cert, '-subj', '/CN=localhost', '-addext', 'subjectAltName=IP:127.0.0.1'], options);
  const seen = new Set();
  const server = createServer({ key: readFileSync(key), cert: readFileSync(cert) }, async (req, res) => {
    const path = req.url.split('?')[0];
    const mcp = path === '/mcp/magpie/hub';
    const expected = mcp ? 'Bearer test-mcp' : 'Bearer test-model';
    if ((!mcp && path !== '/v1/messages') || req.headers.authorization !== expected) {
      seen.add('rejected');
      res.writeHead(401).end();
      return;
    }
    if (req.method === 'GET') return res.writeHead(405).end();
    let body = '';
    for await (const chunk of req) body += chunk;
    const request = JSON.parse(body || '{}');
    if (!mcp) {
      seen.add('model:' + request.model);
      return answerModel(res, request);
    }
    seen.add(request.method);
    if (request.id === undefined) return res.writeHead(202).end();
    const result = request.method === 'initialize'
      ? { protocolVersion: request.params.protocolVersion, capabilities: { tools: {} },
          serverInfo: { name: 'fixture', version: '1.0' } }
      : { tools: [] };
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id: request.id, result }));
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); server.closeAllConnections(); });
  const { config, env, credentialEnv } = plan('claude', 'https://127.0.0.1:' + server.address().port);
  Object.assign(options.env, env, { NODE_EXTRA_CA_CERTS: cert,
    [credentialEnv.mcp]: 'test-mcp', [credentialEnv.model]: 'test-model' });
  const { stdout } = await execFile('claude', ['-p', 'status', '--strict-mcp-config', '--mcp-config',
    JSON.stringify(config), '--tools', '', '--no-session-persistence'], options);
  assert.equal(stdout.trim(), 'ok');
  assert.ok(seen.has('initialize') && seen.has('tools/list'));
  assert.ok(seen.has('model:' + env.ANTHROPIC_MODEL));
  assert.ok(!seen.has('rejected'));
});
