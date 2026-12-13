import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONTRACT, planEnterpriseRuntime } from '../../plugins/lingmiao-ai-bridge/contracts/enterprise/enterprise-runtime.mjs';

const trustedOrigin = 'https://gateway.example.test:8443';
const url = trustedOrigin + '/mcp/magpie/hub';
const profile = { contract: CONTRACT, model: 'vendor/model-1.2', mcp: true };
const defaults = {
  mode: 'enterprise', host: 'claude', executionScope: 'isolated-session',
  trustedOrigin, existingServers: {}, existingProviders: {}, profile
};
const plan = overrides => planEnterpriseRuntime({ ...defaults, ...overrides });

test('Claude Code receives independent model and MCP credential references', () => {
  assert.deepEqual(plan(), {
    action: 'ready', host: 'claude',
    env: { ANTHROPIC_BASE_URL: trustedOrigin, ANTHROPIC_MODEL: profile.model },
    credentialEnv: { model: 'ANTHROPIC_AUTH_TOKEN', mcp: 'AGENTOS_MCP_TOKEN' },
    config: { mcpServers: { agentos: {
      type: 'http', url, headers: { Authorization: 'Bearer ${AGENTOS_MCP_TOKEN}' }
    } } }
  });
});

test('Codex uses a scoped Responses provider without changing the default API key', () => {
  assert.deepEqual(plan({ host: 'codex', executionScope: 'local-user' }), {
    action: 'ready', host: 'codex', env: {},
    credentialEnv: { model: 'AGENTOS_MODEL_TOKEN', mcp: 'AGENTOS_MCP_TOKEN' },
    config: {
      model: profile.model, model_provider: 'agentos',
      model_providers: { agentos: { name: 'AgentOS', base_url: trustedOrigin + '/v1',
        env_key: 'AGENTOS_MODEL_TOKEN', wire_api: 'responses' } },
      mcp_servers: { agentos: { url, bearer_token_env_var: 'AGENTOS_MCP_TOKEN', enabled: true } }
    }
  });
});

for (const host of ['claude', 'codex']) {
  test(host + ' can receive just a model, just MCP, or no enterprise grant', () => {
    const model = plan({ host, profile: { ...profile, mcp: false }, existingServers: { agentos: {} } });
    assert.equal(model.action, 'ready');
    assert.deepEqual(Object.keys(model.credentialEnv), ['model']);
    assert.doesNotMatch(JSON.stringify(model), /MCP|mcp/);
    const mcp = plan({ host, profile: { ...profile, model: null }, existingProviders: { agentos: {} } });
    assert.equal(mcp.action, 'ready');
    assert.deepEqual(Object.keys(mcp.credentialEnv), ['mcp']);
    assert.deepEqual(mcp.env, {});
    assert.doesNotMatch(JSON.stringify(mcp), /MODEL|model|ANTHROPIC/);
    assert.equal(plan({ host, profile: { ...profile, model: null, mcp: false } }).code, 'NO_CAPABILITIES');
  });

  test(host + ' never replaces or copies existing local tools and private provider config', () => {
    const { mcpServers } = JSON.parse(readFileSync(new URL(
      '../../plugins/lingmiao-ai-bridge/mcp/mcp-codex.json', import.meta.url), 'utf8'));
    const input = { host, existingServers: { ...mcpServers, playwright: { command: 'local' } },
      existingProviders: { personal: { apiKey: 'private-fixture' } } };
    const before = structuredClone(input);
    const result = plan(input);
    assert.equal(result.action, 'ready');
    assert.deepEqual(plan(input), result);
    assert.deepEqual(input, before);
    assert.doesNotMatch(JSON.stringify(result), /context-mode|codebase-memory|image-mcp|playwright|private-fixture/);
    result.config.model = 'other';
    assert.notDeepEqual(plan(input), result);
    assert.deepEqual(input, before);
  });
}

test('collisions and unreadable configs reject the whole overlay', () => {
  for (const [input, code] of [
    [{ existingServers: { agentos: { url } } }, 'NAME_CONFLICT'],
    [{ existingProviders: { agentos: {} } }, 'PROVIDER_CONFLICT'],
    [{ existingServers: null }, 'CONFIG_INSPECTION_REQUIRED'],
    [{ existingProviders: undefined }, 'CONFIG_INSPECTION_REQUIRED']
  ]) assert.deepEqual(plan(input), { action: 'blocked', code });
});

test('only verified execution modes and fixed HTTPS endpoints may produce plans', () => {
  assert.equal(planEnterpriseRuntime({ mode: 'personal' }).action, 'skip');
  for (const value of [null, [], false, undefined]) assert.equal(planEnterpriseRuntime(value).action, 'blocked');
  for (const input of [{ executionScope: 'shared-user' }, { mode: 'admin' }, { host: 'unknown' }])
    assert.equal(plan(input).action, 'blocked');
  for (const origin of [undefined, {}, 'http://gateway.example.test', 'https://key:secret@example.test',
    trustedOrigin + '/', trustedOrigin + '?secret', trustedOrigin + '/api', trustedOrigin + '#secret']) {
    assert.deepEqual(plan({ trustedOrigin: origin, profile: { ...profile, mcp: false } }),
      { action: 'blocked', code: 'ENDPOINT_UNTRUSTED' });
  }
});

test('unversioned or executable profile fields are neither accepted nor echoed', () => {
  for (const field of [{ token: 'private-fixture' }, { model: 'x\nENV=private-fixture' },
    { model: 'x/../y' }, { model: 'bad model' }, { model: '--flag' }, { model: 'a'.repeat(129) },
    { model: true }, { mcp: 'true' }, { mcpUrl: url }, { contract: 'v0' }, { env: {} }, { headers: {} }]) {
    assert.deepEqual(plan({ profile: { ...profile, ...field } }), { action: 'blocked', code: 'PROFILE_INVALID' });
  }
  assert.equal(plan({ profile: { ...profile, get model() { throw new Error('invalid'); } } }).code, 'PROFILE_INVALID');
});
