// Only CloudCLI may supply the verified runtime context. A plan is a disposable
// overlay, never a grant, a complete host config, or a channel for credentials.
import { CONTRACT as PREVIEW, SERVER_NAME, planEnterpriseMcp } from './enterprise-mcp-preview.mjs';

export const CONTRACT = 'agentos/enterprise-runtime/v1';
const modelId = /^[a-zA-Z0-9][a-zA-Z0-9._:-]*(?:\/[a-zA-Z0-9][a-zA-Z0-9._:-]*)*$/;
const record = value => value !== null && typeof value === 'object'
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const blocked = code => ({ action: 'blocked', code });

function validProfile(profile) {
  if (!record(profile) || Reflect.ownKeys(profile).length !== 3) return false;
  for (const key of ['contract', 'model', 'mcp']) {
    const field = Object.getOwnPropertyDescriptor(profile, key);
    if (!field?.enumerable || !Object.hasOwn(field, 'value')) return false;
  }
  return profile.contract === CONTRACT && typeof profile.mcp === 'boolean'
    && (profile.model === null || (typeof profile.model === 'string'
      && profile.model.length <= 128 && modelId.test(profile.model)));
}

function validOrigin(origin) {
  if (typeof origin !== 'string') return false;
  try {
    const url = new URL(origin);
    return url.protocol === 'https:' && origin === url.origin;
  } catch {
    return false;
  }
}

export function planEnterpriseRuntime(options) {
  if (!record(options)) return blocked('MODE_REQUIRED');
  const { mode, host, executionScope, trustedOrigin, profile,
    existingServers, existingProviders } = options;
  if (mode === 'personal') return { action: 'skip', code: 'PERSONAL_MODE' };
  if (mode !== 'enterprise') return blocked('MODE_REQUIRED');
  if (!['claude', 'codex'].includes(host)) return blocked('HOST_UNSUPPORTED');
  if (!['local-user', 'isolated-session'].includes(executionScope))
    return blocked('ISOLATION_REQUIRED');
  if (!validProfile(profile)) return blocked('PROFILE_INVALID');
  const { model, mcp } = profile;
  if (!model && !mcp) return blocked('NO_CAPABILITIES');
  if (!validOrigin(trustedOrigin)) return blocked('ENDPOINT_UNTRUSTED');

  // Build from scratch on every launch, with no secrets or user config copied.
  const env = {};
  const credentialEnv = {};
  const config = {};
  if (model) {
    if (!record(existingProviders)) return blocked('CONFIG_INSPECTION_REQUIRED');
    if (Object.hasOwn(existingProviders, SERVER_NAME)) return blocked('PROVIDER_CONFLICT');
    if (host === 'claude') {
      env.ANTHROPIC_BASE_URL = trustedOrigin;
      env.ANTHROPIC_MODEL = model;
      credentialEnv.model = 'ANTHROPIC_AUTH_TOKEN';
    } else {
      credentialEnv.model = 'AGENTOS_MODEL_TOKEN';
      config.model = model;
      config.model_provider = SERVER_NAME;
      config.model_providers = {
        [SERVER_NAME]: {
          name: 'AgentOS', base_url: trustedOrigin + '/v1',
          env_key: credentialEnv.model, wire_api: 'responses'
        }
      };
    }
  }
  if (mcp) {
    const preview = planEnterpriseMcp({
      mode, host, executionScope, trustedOrigin, existingServers,
      profile: { contract: PREVIEW, mcpUrl: trustedOrigin + '/mcp/magpie/hub' }
    });
    if (preview.action !== 'propose-add') return blocked(preview.code);
    config[host === 'claude' ? 'mcpServers' : 'mcp_servers'] = {
      [SERVER_NAME]: preview.entry
    };
    credentialEnv.mcp = preview.credentialEnv;
  }
  return { action: 'ready', host, config, env, credentialEnv };
}
