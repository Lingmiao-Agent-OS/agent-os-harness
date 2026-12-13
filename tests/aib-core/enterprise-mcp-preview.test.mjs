import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTRACT, planEnterpriseMcp } from '../../plugins/lingmiao-ai-bridge/contracts/enterprise/enterprise-mcp-preview.mjs';

const origin = 'https://gateway.example.test';
const mcpUrl = origin + '/mcp/magpie/hub';
const profile = { contract: CONTRACT, mcpUrl };
const args = { mode: 'enterprise', host: 'claude', executionScope: 'local-user',
  trustedOrigin: origin, profile, existingServers: { 'context-mode': { command: 'node' } } };

test('preview Claude HTTP config without mutating existing tools or including a secret', () => {
  const before = JSON.stringify(args);
  const result = planEnterpriseMcp(args);
  assert.equal(result.action, 'propose-add');
  assert.equal(result.applied, false);
  assert.equal(result.activation, 'NOT_VERIFIED');
  assert.deepEqual(result.entry, { type: 'http', url: mcpUrl,
    headers: { Authorization: 'Bearer ${AGENTOS_MCP_TOKEN}' } });
  assert.equal(JSON.stringify(args), before);
});

test('preview Codex HTTP server using environment reference', () => {
  const result = planEnterpriseMcp({ ...args, host: 'codex', executionScope: 'isolated-session' });
  assert.deepEqual(result.entry, { url: mcpUrl, bearer_token_env_var: 'AGENTOS_MCP_TOKEN', enabled: true });
});

test('personal mode never generates an enterprise connection', () => {
  assert.equal(planEnterpriseMcp({ mode: 'personal' }).action, 'skip');
});

test('unknown or shared execution scope is blocked', () => {
  for (const executionScope of [undefined, 'shared-user', 'root']) {
    assert.equal(planEnterpriseMcp({ ...args, executionScope }).code, 'ISOLATION_REQUIRED');
  }
});

test('untrusted or noncanonical endpoints are rejected without reflecting supplied data', () => {
  for (const endpoint of ['http://gateway.example.test/mcp/magpie/hub',
    'https://other.example.test/mcp/magpie/hub',
    'https://user:secret@gateway.example.test/mcp/magpie/hub',
    mcpUrl + '?token=secret', mcpUrl + '#secret', mcpUrl + '/',
    origin + '/mcp/../mcp/magpie/hub', origin + '/admin']) {
    const result = planEnterpriseMcp({ ...args, profile: { ...profile, mcpUrl: endpoint } });
    assert.equal(result.code, 'ENDPOINT_UNTRUSTED');
    assert.equal(JSON.stringify(result).includes('secret'), false);
  }
  assert.equal(planEnterpriseMcp({ ...args, trustedOrigin: origin + '/admin' }).code, 'ENDPOINT_UNTRUSTED');
});

test('unknown profile fields including credentials are rejected', () => {
  const result = planEnterpriseMcp({ ...args, profile: { ...profile, token: 'secret' } });
  assert.equal(result.code, 'PROFILE_INVALID');
  assert.equal(JSON.stringify(result).includes('secret'), false);
});

test('existing entry and unreadable config are never overwritten', () => {
  assert.equal(planEnterpriseMcp({ ...args, existingServers: null }).code, 'CONFIG_INSPECTION_REQUIRED');
  assert.equal(planEnterpriseMcp({ ...args,
    existingServers: { agentos: { url: mcpUrl }, 'context-mode': {} } }).code, 'NAME_CONFLICT');
  assert.equal(planEnterpriseMcp({ ...args, host: 'unknown' }).code, 'HOST_UNSUPPORTED');
});
