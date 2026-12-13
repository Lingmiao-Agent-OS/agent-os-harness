// Preview only: this module never writes host configuration or obtains credentials.
// The caller must verify enterprise identity, effective policy and execution isolation.
export const CONTRACT = 'agentos/enterprise-mcp-preview/v1';
export const SERVER_NAME = 'agentos';
const HUB_PATH = '/mcp/magpie/hub';
const TOKEN_ENV = 'AGENTOS_MCP_TOKEN';

const record = value => value !== null && typeof value === 'object'
  && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const own = (value, name) => Object.prototype.hasOwnProperty.call(value, name);
const exactKeys = (value, names) => record(value)
  && Object.keys(value).length === names.length && names.every(name => own(value, name));
const blocked = code => ({ contract: CONTRACT, action: 'blocked', code, applied: false });

function approvedEndpoint(endpoint, trustedOrigin) {
  if (typeof endpoint !== 'string' || typeof trustedOrigin !== 'string') return false;
  try {
    const origin = new URL(trustedOrigin);
    const url = new URL(endpoint);
    return origin.protocol === 'https:' && trustedOrigin === origin.origin
      && !origin.username && !origin.password
      && url.origin === origin.origin
      && !url.username && !url.password
      && endpoint === origin.origin + HUB_PATH;
  } catch {
    return false;
  }
}

// trustedOrigin and executionScope come from the verified CloudCLI runtime,
// never from the enterprise profile or an agent-supplied project parameter.
export function planEnterpriseMcp({
  mode, host, executionScope, trustedOrigin, profile, existingServers
} = {}) {
  if (mode === 'personal') return { contract: CONTRACT, action: 'skip',
    code: 'PERSONAL_MODE', applied: false };
  if (mode !== 'enterprise') return blocked('MODE_REQUIRED');
  if (!['claude', 'codex'].includes(host)) return blocked('HOST_UNSUPPORTED');
  if (!['local-user', 'isolated-session'].includes(executionScope))
    return blocked('ISOLATION_REQUIRED');
  // Reject arbitrary headers, tokens, custom executables and unversioned profiles.
  if (!exactKeys(profile, ['contract', 'mcpUrl'])
    || profile.contract !== CONTRACT) return blocked('PROFILE_INVALID');
  if (!approvedEndpoint(profile.mcpUrl, trustedOrigin)) return blocked('ENDPOINT_UNTRUSTED');
  if (!record(existingServers)) return blocked('CONFIG_INSPECTION_REQUIRED');
  // Ownership and rollback receipts are future integration work. Never assume
  // an existing same-name entry belongs to us, even if its URL matches.
  if (own(existingServers, SERVER_NAME)) return blocked('NAME_CONFLICT');
  const entry = host === 'claude'
    ? { type: 'http', url: profile.mcpUrl,
        headers: { Authorization: 'Bearer ${' + TOKEN_ENV + '}' } }
    : { url: profile.mcpUrl, bearer_token_env_var: TOKEN_ENV, enabled: true };
  return { contract: CONTRACT, action: 'propose-add', applied: false,
    host, serverName: SERVER_NAME, entry, credentialEnv: TOKEN_ENV,
    activation: 'NOT_VERIFIED' };
}
