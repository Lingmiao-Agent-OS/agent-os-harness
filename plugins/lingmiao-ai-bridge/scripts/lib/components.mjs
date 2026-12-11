import fs from 'node:fs';
import { manageGraphify } from '../../providers/graphify/graphify.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { installOCR, managedOcrBinary } from '../../providers/ocr/ocr-installer.mjs';
import { inspectBrowser, executeBrowserInstall, writeBrowserRecord } from '../../providers/browser/browser.mjs';
import { manageClaudeHud } from './claude-hud.mjs';
import { manageReviewRunner } from '../../providers/ocr/cnb-runner/review-runner-setup.mjs';
import { installTimeouts, inspectInstallLock, recoverInstallLock } from '../../mcp/context-mode/scripts/install-lock.mjs';

export { inspectBrowser } from '../../providers/browser/browser.mjs';

const optional = ['browser', 'cnb-cli', 'octop-memory', 'context-mode', 'rtk', 'caveman', 'graphify', 'context7', 'deepwiki', 'image-mcp', 'ocr', 'tas', 'uupm', 'jeecg', 'lark'];
const contextProviders = ['context-mode', 'rtk', 'caveman'];
const safeJSON = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
const unimplemented = (component, operation) => ({ component, operation, status: 'not_implemented', error: true, changed: false, executed: false, reason: 'No verified installation/upgrade/removal adapter is implemented for this component. No installation state was written.' });

export function inspectCnbCli({ root = process.cwd(), env = process.env, probe = false } = {}) {
  const command = env.AIB_CNB_CLI || 'cnb';
  const binary = executable(command, env);
  const base = { component: 'cnb-cli', provider: 'cnb', command, binary, probe: probe ? 'NOT_RUN' : 'NOT_RUN', ok: false, cli: Boolean(binary), fix: 'npm install -g @cnbcool/cnb-cli' };
  if (!binary) return { ...base, status: 'BLOCKED', reason: 'The official CNB CLI is not installed. No fallback API call was attempted.' };
  const version = spawnSync(binary, ['--version'], { cwd: root, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 5000, windowsHide: true, shell: false });
  if (version.error || version.status !== 0) return { ...base, status: 'FAIL', probe: 'FAIL', reason: 'CNB CLI did not return a version.', exitCode: version.status };
  const versionText = `${version.stdout || ''}\n${version.stderr || ''}`.trim();
  const value = versionText.match(/\d+(?:\.\d+){1,3}(?:[-+][\w.-]+)?/)?.[0] || versionText.slice(0, 100);
  if (!probe) return { ...base, status: 'PASS', ok: true, version: value, reason: 'CNB CLI version check passed. Endpoint authentication and remote operations were not run.' };
  const help = spawnSync(binary, ['--help'], { cwd: root, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 5000, windowsHide: true, shell: false });
  if (help.error || help.status !== 0) return { ...base, status: 'FAIL', probe: 'FAIL', version: value, reason: 'CNB CLI version passed but the minimal help probe failed.', exitCode: help.status };
  return { ...base, status: 'PASS', ok: true, probe: 'PASS', version: value, reason: 'CNB CLI version and minimal help probes passed. Authentication and write operations were not attempted.' };
}

export function installCnbCli({ root = process.cwd(), env = process.env, confirm = false } = {}) {
  const plan = { command: env.AIB_NPM || 'npm', args: ['install', '-g', '@cnbcool/cnb-cli'], scope: 'global', reason: 'Install the official CNB CLI without writing credentials or repository remotes.' };
  if (!confirm) return { component: 'cnb-cli', status: 'planned', changed: false, executed: false, plan, reason: 'CNB CLI installation requires --confirm.' };
  const result = spawnSync(plan.command, plan.args, { cwd: root, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 180000, windowsHide: true, shell: false });
  if (result.error || result.status !== 0) return { component: 'cnb-cli', status: 'FAIL', error: true, changed: false, executed: true, plan, exitCode: result.status, reason: result.error?.code || 'CNB_CLI_INSTALL_FAILED' };
  const inspection = inspectCnbCli({ root, env, probe: true });
  return { component: 'cnb-cli', status: inspection.ok ? 'PASS' : 'BLOCKED', error: !inspection.ok, changed: inspection.ok, executed: true, plan, inspection, reason: inspection.ok ? 'CNB CLI installation and minimal validation passed.' : 'Installer completed but CNB CLI validation is still blocked.' };
}

export function contextRegistrations({ root, hostRoot, host = 'claude', env = process.env, manifest }) {
  const files = [...new Set([path.join(hostRoot, '.mcp.json'), path.join(hostRoot, 'mcp.json'), path.join(hostRoot, 'settings.json'), path.join(root, '.mcp.json'), ...(env.AIB_MCP_CONFIG ? [path.resolve(env.AIB_MCP_CONFIG)] : [])])];
  const sources = [{ source: 'plugin manifest', value: manifest }];
  const errors = [];
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const value = safeJSON(file);
    if (value) sources.push({ source: file, value });
    else errors.push({ source: file, status: 'unreadable' });
  }
  const effective = new Map(), disabled = new Set();
  for (const { source, value } of sources) {
    for (const name of value.disabledMcpServers || []) disabled.add(name);
    for (const component of contextProviders) {
      if (Object.hasOwn(value.mcpServers || {}, component)) effective.set(component, { component, source, config: value.mcpServers[component] });
    }
  }
  const registrations = [...effective.values()].filter(({ component, config }) => config && config.disabled !== true && config.enabled !== false && !disabled.has(component)).map(({ component, source }) => ({ component, source }));
  const providers = [...new Set(registrations.map((item) => item.component))];
  const uninspectedSources = host === 'codex' ? [path.join(hostRoot, 'config.toml'), 'Codex native plugin enablement'] : host === 'cursor' ? ['Cursor native plugin enablement'] : [];
  return { status: providers.length > 1 ? 'FAIL' : errors.length ? 'FAIL' : uninspectedSources.length ? 'NOT_RUN' : 'PASS', providers, registrations, disabledProviders: [...disabled], inspectedSources: sources.map((item) => item.source), uninspectedSources, errors, boundary: 'Effective declarations after inspected JSON overrides and explicit disable controls. This is not a running-session or global host-configuration certification; other formats and the old plan ledger do not prove activation.' };
}

function readContextMcpLine(child, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    let buffer = '';
    const timer = setTimeout(() => reject(new Error('MCP_HANDSHAKE_TIMEOUT')), timeoutMs);
    const onData = (chunk) => {
      buffer += chunk.toString();
      let index;
      while ((index = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, index);
        buffer = buffer.slice(index + 1);
        if (!line.trim()) continue;
        try {
          const value = JSON.parse(line);
          if (value.id === 'aib-doctor') {
            clearTimeout(timer);
            child.stdout.off('data', onData);
            resolve(value);
            return;
          }
        } catch { /* Ignore non-JSON diagnostics; stderr is reported only as a redacted status. */ }
      }
    };
    child.stdout.on('data', onData);
    child.once('error', (error) => { clearTimeout(timer); reject(error); });
    child.once('exit', (code, signal) => {
      if (!timer) return;
      clearTimeout(timer);
      reject(new Error('MCP_CONNECTION_CLOSED:' + (code ?? 'null') + '/' + (signal ?? 'null')));
    });
  });
}

export async function probeContextModeMcp({ pluginRoot, env = process.env, timeoutMs = 5000 } = {}) {
  const entry = path.join(pluginRoot, 'mcp', 'context-mode', 'start.mjs');
  const child = spawn(process.execPath, [entry], {
    cwd: env.AIB_PROJECT_ROOT || process.cwd(),
    env: { ...env, CONTEXT_MODE_EMBEDDED_PLUGIN_TOOLS: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  });
  const request = async (method, params = {}) => {
    const pending = readContextMcpLine(child, timeoutMs);
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 'aib-doctor', method, params }) + '\n');
    return pending;
  };
  let initialized = false;
  try {
    const result = await request('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'aib-doctor', version: '1' } });
    if (result.jsonrpc !== '2.0' || result.error || typeof result.result?.protocolVersion !== 'string' || !result.result.capabilities || typeof result.result.serverInfo?.name !== 'string') throw new Error('MCP_INVALID_INITIALIZE');
    initialized = true;
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    const tools = await request('tools/list', {});
    if (tools.jsonrpc !== '2.0' || tools.error || !Array.isArray(tools.result?.tools)) throw new Error('MCP_INVALID_TOOLS_LIST');
    child.stdin.end();
    const exit = await new Promise((resolve) => {
      const timer = setTimeout(() => { child.kill('SIGKILL'); resolve({ code: null, signal: 'SIGKILL' }); }, timeoutMs);
      child.once('exit', (code, signal) => { clearTimeout(timer); resolve({ code, signal }); });
    });
    if (exit.code !== 0 || exit.signal) throw new Error('MCP_EXIT_FAILED');
    return { status: 'PASS', ok: true, protocolVersion: result.result.protocolVersion, toolCount: tools.result.tools.length, reason: 'Context Mode MCP initialize, initialized notification, tools/list and clean exit all passed.' };
  } catch (error) {
    try { child.kill('SIGTERM'); } catch {}
    return { status: 'FAIL', ok: false, reason: error.message === 'MCP_CONNECTION_CLOSED:null/null' ? 'CONNECTION_CLOSED' : error.message || 'MCP_HANDSHAKE_FAILED' };
  } finally {
    if (!child.killed && child.exitCode === null) { try { child.stdin.end(); } catch {} }
  }
}

export async function inspectContextMode({ pluginRoot, probeNative = false, probeMcp = false, env = process.env }) {
  const entry = path.join(pluginRoot, 'mcp', 'context-mode', 'scripts', 'runtime.mjs');
  try {
    const { inspectRuntime } = await import(pathToFileURL(entry).href + '?doctor=' + Date.now());
    const report = inspectRuntime({ root: path.dirname(path.dirname(entry)), probeNative: probeNative || probeMcp });
    if (!report.ok || (probeNative && report.native !== 'PASS')) return { component: 'context-mode', ok: false, status: report.status, report, liveMcpHandshake: probeMcp ? 'BLOCKED' : 'NOT_RUN' };
    if (!probeMcp) return { component: 'context-mode', ok: true, status: report.status, report, liveMcpHandshake: 'NOT_RUN' };
    const live = await probeContextModeMcp({ pluginRoot, env });
    return { component: 'context-mode', ok: live.ok, status: live.ok ? report.status : 'FAIL', report, liveMcpHandshake: live.status, liveMcp: live };
  } catch {
    return { component: 'context-mode', ok: false, status: 'NOT_READY', reason: 'The embedded runtime could not be inspected. No provider was started or installed.', liveMcpHandshake: probeMcp ? 'BLOCKED' : 'NOT_RUN' };
  }
}

function executable(command, env) {
  const suffixes = process.platform === 'win32' ? ['', ...(env.PATHEXT || '.EXE;.CMD;.BAT').split(';')] : [''];
  const directories = command.includes('/') || command.includes('\\') ? [''] : (env.PATH || '').split(path.delimiter);
  for (const directory of directories) for (const suffix of suffixes) {
    const candidate = path.resolve(directory || '.', command + suffix);
    try { if (fs.statSync(candidate).isFile()) { fs.accessSync(candidate, fs.constants.X_OK); return candidate; } } catch { /* Search the next PATH entry. */ }
  }
  return null;
}

function delegationEnvironment(env) {
  // OCR delegation is deterministic; it must not fall back to independent model credentials.
  return { ...Object.fromEntries(Object.entries(env).filter(([name]) => !/(?:API_?KEY|ACCESS_?TOKEN|AUTH_?TOKEN|SECRET|PASSWORD)$/i.test(name))), OCR_NO_UPDATE: '1' };
}

function runOCR(binary, args, root, env) {
  const result = spawnSync(binary, args, { cwd: root, env: delegationEnvironment(env), encoding: 'utf8', input: '', timeout: 8000, maxBuffer: 1024 * 1024, windowsHide: true, killSignal: 'SIGKILL', shell: false });
  if (result.error || result.status !== 0) return { ok: false, exitCode: result.status, failure: result.error?.code || 'NONZERO_EXIT' };
  try { return { ok: true, value: JSON.parse(result.stdout) }; }
  catch { return { ok: false, failure: 'INVALID_JSON' }; }
}

export function inspectOCR({ root, env = process.env, probe = false, dataDir = env.AIB_DATA_DIR }) {
  let managed;
  try { if (!env.AIB_OCR_BIN) managed = managedOcrBinary(dataDir); }
  catch (error) { return { component: 'ocr', ok: false, installed: false, status: 'INTEGRITY_FAILED', probe: 'NOT_RUN', reason: error.code || 'OCR_MANAGED_BINARY_UNVERIFIED', preferredMode: 'delegation', fallbackProviders: ['manual', 'host'] }; }
  const binary = managed?.binary || executable(env.AIB_OCR_BIN || 'ocr', env);
  const base = { component: 'ocr', preferredMode: 'delegation', fallbackProviders: ['manual', 'host'], installed: Boolean(binary), binary, probe: 'NOT_RUN', ok: false };
  if (!binary) return { ...base, status: 'NOT_INSTALLED', reason: 'OCR executable was not found. Use manual or host Review; no installation was attempted.' };
  if (!probe) return { ...base, status: 'UNVERIFIED', reason: 'Executable found; use --component=ocr --check to verify deterministic delegation.' };
  const version = spawnSync(binary, ['version'], { cwd: root, env: delegationEnvironment(env), encoding: 'utf8', input: '', timeout: 2000, maxBuffer: 65536, windowsHide: true, killSignal: 'SIGKILL', shell: false });
  base.version = version.status === 0 ? version.stdout.match(/\bv?(\d+\.\d+\.\d+(?:[-+][\w.-]+)?)/)?.[1] || null : null;
  // Pinned upstream contract: alibaba/open-code-review@39515dca6161fb7fd176d87704b2b10e5f7a0c36,
  // cmd/opencodereview/delegate_cmd.go. Neither command calls a model or starts a review session.
  const preview = runOCR(binary, ['delegate', 'preview', '--format', 'json'], root, env);
  const data = preview.value;
  if (!preview.ok || data?.schema_version !== '1' || !['workspace', 'range', 'commit'].includes(data.mode) || !Array.isArray(data.reviewable_files) || !Array.isArray(data.excluded_files)) return { ...base, status: 'DELEGATION_UNAVAILABLE', probe: 'FAIL', reason: preview.failure || 'UNSUPPORTED_PREVIEW_SCHEMA', exitCode: preview.exitCode };
  const candidate = data.reviewable_files.find((item) => typeof item.path === 'string' && item.path && !item.path.startsWith('-') && !path.isAbsolute(item.path) && !item.path.split(/[\\/]/).includes('..'))?.path || '_aib_doctor_probe_.txt';
  const rules = runOCR(binary, ['delegate', 'rule', '--format', 'json', candidate], root, env);
  if (!rules.ok || rules.value?.schema_version !== '1' || !Array.isArray(rules.value.groups)) return { ...base, status: 'DELEGATION_UNAVAILABLE', probe: 'FAIL', reason: rules.failure || 'UNSUPPORTED_RULE_SCHEMA', exitCode: rules.exitCode };
  return { ...base, ok: true, status: 'READY', probe: 'PASS', schemaVersion: data.schema_version, reviewableCount: data.reviewable_files.length, excludedCount: data.excluded_files.length, ruleGroupCount: rules.value.groups.length, reason: 'Real delegation preview and rule commands returned the supported JSON schema. No model call or code edit was requested.' };
}

const expand = (value, env) => String(value || '').replace(/\$\{(?:env:)?([A-Z_][A-Z0-9_]*)(?::-([^}]*))?\}/g, (_, name, fallback) => env[name] || fallback || '');

function imageConfiguration(manifest, env) {
  const config = manifest.mcpServers?.['image-mcp'];
  if (config?.type !== 'http') return { ok: false, status: 'NOT_REGISTERED', reason: 'The resident HTTP MCP entry is missing.' };
  let url;
  try { url = new URL(expand(config.url, env)); } catch { return { ok: false, status: 'INVALID_ENDPOINT', reason: 'The configured endpoint is not a valid URL.' }; }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback))) return { ok: false, status: 'INVALID_ENDPOINT', reason: 'Use HTTPS (or loopback HTTP) without credentials embedded in the URL.' };
  const headers = Object.fromEntries(Object.entries(config.headers || config.http_headers || {}).map(([key, value]) => [key, expand(value, env)]));
  if (config.bearer_token_env_var) headers.Authorization = `Bearer ${env[config.bearer_token_env_var] || ''}`;
  const authorization = headers.Authorization || headers.authorization || '';
  const credentialPresent = /^Bearer\s+\S+$/i.test(authorization) && !authorization.includes('${') && !/^Bearer\s+(?:undefined|null)$/i.test(authorization);
  return { ok: credentialPresent, status: credentialPresent ? 'CONFIGURED' : 'MISSING_CREDENTIAL', credentialPresent, endpoint: url.origin, url: url.href, headers, reason: credentialPresent ? 'Endpoint and credential configuration are present; live MCP availability is not yet verified.' : 'IMAGE_MCP_KEY is missing or unresolved. Credential values are never included in the report.' };
}

function mcpMessage(text) {
  try { const value = JSON.parse(text); if (value?.id === 'aib-doctor') return value; } catch { /* Try event-stream frames. */ }
  const frames = text.split(/\r?\n\r?\n/);
  for (const frame of frames.slice(0, -1)) {
    const data = frame.split(/\r?\n/).filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trimStart()).join('\n');
    try { const value = JSON.parse(data); if (value?.id === 'aib-doctor') return value; } catch { /* Ignore comments and incomplete frames. */ }
  }
  return null;
}

async function readMcpMessage(response) {
  if (!response.body) throw new Error('EMPTY_RESPONSE');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = '', bytes = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > 512 * 1024) throw new Error('OVERSIZED_RESPONSE');
      text += decoder.decode(part.value, { stream: true });
      const value = mcpMessage(text);
      if (value) return value;
    }
    return mcpMessage(text + '\n\n');
  } finally { await reader.cancel().catch(() => {}); }
}

export async function inspectImageMcp({ manifest, env = process.env, probe = false }) {
  const config = imageConfiguration(manifest, env);
  const { url, headers, ...publicConfig } = config;
  const base = { component: 'image-mcp', ...publicConfig, probe: 'NOT_RUN', ok: false, configured: config.ok };
  if (!config.ok || !probe) return base;
  let sessionId;
  try {
    const response = await fetch(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 'aib-doctor', method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'aib-doctor', version: manifest.version || '3.0.0' } } }), signal: AbortSignal.timeout(5000), redirect: 'error' });
    sessionId = response.headers.get('mcp-session-id');
    if (!response.ok) { await response.body?.cancel(); return { ...base, status: response.status === 401 || response.status === 403 ? 'AUTH_REJECTED' : 'ENDPOINT_UNAVAILABLE', probe: 'FAIL', httpStatus: response.status, reason: 'The endpoint rejected the MCP initialization request. Response contents and credentials are redacted.' }; }
    const value = await readMcpMessage(response);
    if (value?.jsonrpc !== '2.0' || value?.error || typeof value?.result?.protocolVersion !== 'string' || !value.result.capabilities || typeof value.result.capabilities !== 'object' || Array.isArray(value.result.capabilities) || typeof value.result.serverInfo?.name !== 'string' || typeof value.result.serverInfo?.version !== 'string') return { ...base, status: 'MCP_UNAVAILABLE', probe: 'FAIL', reason: 'The endpoint did not return an MCP initialize result.' };
    return { ...base, ok: true, status: 'READY', probe: 'PASS', protocolVersion: /^\d{4}-\d{2}-\d{2}$/.test(value.result.protocolVersion) ? value.result.protocolVersion : 'unrecognized', reason: 'MCP initialize succeeded using the configured credentials. Image generation was not executed.' };
  } catch { return { ...base, status: 'ENDPOINT_UNAVAILABLE', probe: 'FAIL', reason: 'The MCP probe failed or timed out. No credential or response contents are logged.' }; }
  finally {
    if (sessionId) {
      try { const response = await fetch(url, { method: 'DELETE', headers: { ...headers, 'Mcp-Session-Id': sessionId }, signal: AbortSignal.timeout(2000), redirect: 'error' }); await response.body?.cancel(); } catch { /* Best-effort cleanup of the probe's own session. */ }
    }
  }
}

export async function manageComponent({ context, component, operation = 'check', confirm = false, probe = false, env = process.env, manifest }) {
  if (component === 'graphify') return manageGraphify({ context, operation, confirm, env });
  if (component === 'claude-hud') return manageClaudeHud({ context, operation, confirm, env });
  if (component === 'review-runner') return manageReviewRunner({context,operation,confirm,probe,env,cnbCli:inspectCnbCli({root:context.root,env,probe:operation==='check'&&probe})});
  const common = { component, operation, changed: false, executed: false };
  if (!optional.includes(component)) return { ...common, status: 'blocked', error: true, reason: 'Unknown component.' };
  if (operation === 'check') {
    let inspection;
    if (component === 'browser') inspection = await inspectBrowser({ context, env, probe: true, launch: true });
    else if (component === 'cnb-cli') inspection = inspectCnbCli({ root: context.root, env, probe: true });
    else if (component === 'context-mode') inspection = await inspectContextMode({ pluginRoot: context.pluginRoot, probeNative: true, probeMcp: true, env });
    else if (component === 'ocr') inspection = inspectOCR({ root: context.root, env, probe: true, dataDir: context.dataDir });
    else if (component === 'image-mcp') inspection = await inspectImageMcp({ manifest, env, probe });
    else return { ...common, status: 'not_implemented', error: true, reason: 'No verified health adapter exists for this component; the old plan ledger is not availability evidence.' };
    const configured = component === 'image-mcp' && !probe && inspection.configured;
    const status = component === 'browser' || component === 'cnb-cli' ? inspection.status : inspection.ok ? 'available' : configured ? 'configured' : 'unavailable';
    return { ...common, status, error: component === 'browser' ? !inspection.ok : !inspection.ok && !configured, inspection, reason: inspection.reason || 'See the component inspection; no installation state was changed.' };
  }
  if (component === 'browser' && ['install', 'repair', 'upgrade'].includes(operation)) {
    const inspection = await inspectBrowser({ context, env, probe: false });
    if (!confirm) return { ...common, status: 'planned', plan: inspection.installPlan || { fix: inspection.fix }, reason: 'Browser installation requires --confirm. Doctor never downloads a browser during a check.' };
    const result = await executeBrowserInstall({ context, env });
    if (result.inspection) result.recordPath = writeBrowserRecord({ context, env, result });
    return result;
  }
  if (component === 'cnb-cli' && ['install', 'repair', 'upgrade'].includes(operation)) return installCnbCli({ root: context.root, env, confirm });
  if (['context-mode', 'image-mcp', 'octop-memory'].includes(component) && operation === 'remove') return { ...common, status: 'blocked', error: true, reason: 'This provider is retained by the architecture. Removal requires an explicit provider migration.' };
  if (['rtk', 'caveman'].includes(component)) return { ...common, status: 'blocked', error: true, reason: 'CONTEXT_PROVIDER_SWITCH_NOT_IMPLEMENTED: effective host registrations must be inspected and switched by a supported adapter; a plan record cannot disable Context Mode.', registrations: contextRegistrations({ ...context, env, manifest }) };
  if (component === 'ocr' && ['install', 'upgrade', 'repair'].includes(operation)) return installOCR({ context, operation, confirm, env, probe: inspectOCR });
  if (component !== 'context-mode' || !['install', 'repair', 'upgrade'].includes(operation)) return unimplemented(component, operation);
  const entry = path.join(context.pluginRoot, 'mcp', 'context-mode', 'scripts', 'setup.mjs');
  const timeout = installTimeouts(env);
  const plan = { scope: 'embedded Context Mode runtime dependencies', command: process.execPath, args: [entry, '--confirm', '--json'], preserve: 'User settings, third-party hooks, resident registrations and CMM are unchanged.', versionPolicy: 'Reinstall the shipped pinned lock; do not fetch a newer provider version.', timeouts: timeout };
  if (!confirm) return { ...common, status: 'planned', plan, reason: 'Dependency setup requires --confirm.' };
  // The child owns npm termination and synchronous stage/lock cleanup. Keep
  // the parent alive for a separate grace window so a slow filesystem cleanup
  // cannot strand the lock before Doctor gets a chance to inspect it.
  const result = spawnSync(process.execPath, plan.args, { cwd: context.root, env, encoding: 'utf8', input: '', timeout: timeout.doctorMs, maxBuffer: 2 * 1024 * 1024, windowsHide: true, killSignal: 'SIGKILL', shell: false });
  let setup;
  try { setup = JSON.parse(result.stdout); } catch { setup = null; }
  const timedOut = result.error?.code === 'ETIMEDOUT' || result.signal === 'SIGKILL';
  let lock = setup?.lock || inspectInstallLock(path.join(context.pluginRoot, 'mcp', 'context-mode'));
  let lockRecovery;
  if (lock?.safeToRecover) {
    lockRecovery = recoverInstallLock(path.join(context.pluginRoot, 'mcp', 'context-mode'));
    lock = lockRecovery;
  }
  const inspection = await inspectContextMode({ pluginRoot: context.pluginRoot, probeNative: true, probeMcp: true, env });
  const ok = !result.error && result.status === 0 && setup?.status === 'installed' && inspection.ok;
  const failure = setup?.failure || (timedOut ? { stage: 'setup-process', code: 'SETUP_TIMEOUT', timedOut: true, timeoutMs: timeout.doctorMs, setupTimeoutMs: timeout.setupMs } : { stage: 'setup-process', code: result.error?.code || 'SETUP_FAILED', timedOut: false });
  const status = ok ? 'installed' : ['active', 'blocked'].includes(lock?.status) || setup?.status === 'blocked' ? 'blocked' : 'failed';
  return { ...common, executed: true, changed: Boolean(setup?.changed), status, error: !ok, exitCode: result.status, signal: result.signal, timedOut, plan, setup, failure, lock, ...(lockRecovery ? { lockRecovery } : {}), inspection, reason: ok ? 'Pinned runtime setup completed and native SQLite/FTS5 validation passed.' : status === 'blocked' ? 'Context Mode repair is blocked by an active or unowned installation lock. No lock was removed.' : 'Runtime setup failed or could not be verified. No successful installation was recorded.' };
}
