import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { resolveChromiumRequirement, compareBrowserVersions } from './browser-version.mjs';
import { resolveProjectRoot, runtimePath } from '../../scripts/lib/project-storage.mjs';

const browserName = 'chromium';
const commandTimeout = 10_000;

function executable(command, env = process.env, platform = process.platform) {
  const suffixes = platform === 'win32' ? ['', ...(env.PATHEXT || '.EXE;.CMD;.BAT').split(';')] : [''];
  const directories = command.includes('/') || command.includes('\\') ? [''] : (env.PATH || '').split(path.delimiter);
  for (const directory of directories) for (const suffix of suffixes) {
    const candidate = path.resolve(directory || '.', `${command}${suffix}`);
    try {
      const stat = fs.statSync(candidate);
      if (stat.isFile()) {
        if (platform === 'win32' || (stat.mode & 0o111)) return candidate;
      }
    } catch { /* Continue searching PATH. */ }
  }
  return null;
}

function readJSON(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

function packageVersion(root, names) {
  for (const name of names) {
    const file = path.join(root, 'node_modules', ...name.split('/'), 'package.json');
    const manifest = readJSON(file);
    if (manifest?.version) return { name, version: manifest.version, manifest: file };
  }
  return null;
}

function cachePath(env, platform = process.platform, home = os.homedir(), root = resolveProjectRoot({ env })) {
  if (env.PLAYWRIGHT_BROWSERS_PATH && env.PLAYWRIGHT_BROWSERS_PATH !== '0') return path.resolve(env.PLAYWRIGHT_BROWSERS_PATH);
  if (env.PLAYWRIGHT_BROWSERS_PATH === '0') return path.join(root, 'node_modules', '.cache', 'ms-playwright');
  if (platform === 'darwin') return path.join(home, 'Library', 'Caches', 'ms-playwright');
  if (platform === 'win32') return path.join(env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), 'ms-playwright');
  return path.join(env.XDG_CACHE_HOME || path.join(home, '.cache'), 'ms-playwright');
}

function isContainer(env = process.env) {
  return env.AIB_CONTAINER === '1' || env.CONTAINER === '1' || fs.existsSync('/.dockerenv') || fs.existsSync('/run/.containerenv');
}

function browserCandidates(cache, platform) {
  const candidates = [];
  let entries = [];
  try { entries = fs.readdirSync(cache, { withFileTypes: true }).filter((entry) => entry.isDirectory() && entry.name.startsWith('chromium-')); } catch { return candidates; }
  entries.sort((a, b) => b.name.localeCompare(a.name, 'en', { numeric: true }));
  for (const entry of entries) {
    const root = path.join(cache, entry.name);
    if (platform === 'darwin') {
      candidates.push(path.join(root, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'));
      for (const arch of process.arch === 'arm64' ? ['arm64', 'x64'] : ['x64', 'arm64']) {
        candidates.push(path.join(root, `chrome-mac-${arch}`, 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'));
      }
    } else if (platform === 'win32') {
      candidates.push(...['chrome-win', 'chrome-win64', 'chrome-win32'].map((directory) => path.join(root, directory, 'chrome.exe')));
    } else {
      candidates.push(...['chrome-linux', 'chrome-linux64'].map((directory) => path.join(root, directory, 'chrome')));
    }
  }
  return candidates;
}

function runVersion(command, args, cwd, env) {
  if (!command) return { status: 'NOT_RUN', version: null, reason: 'Executable is not installed.' };
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: commandTimeout, windowsHide: true, shell: false });
  if (result.error || result.status !== 0) return { status: 'FAIL', version: null, reason: result.error?.code || `exit_${result.status}` };
  const text = `${result.stdout || ''}\n${result.stderr || ''}`.trim();
  return { status: 'PASS', version: text.match(/\d+(?:\.\d+){1,3}/)?.[0] || text.slice(0, 80) || 'unknown' };
}

function runBrowserVersion(file, cwd, env, platform) {
  if (platform !== 'win32' || process.platform !== 'win32') return runVersion(file, ['--version'], cwd, env);
  // Read PE metadata, rather than starting a Windows GUI browser during Doctor.
  return runVersion('powershell.exe', ['-NoProfile','-NonInteractive','-Command','[System.Diagnostics.FileVersionInfo]::GetVersionInfo($env:AIB_BROWSER_VERSION_FILE).ProductVersion'], cwd, { ...env, AIB_BROWSER_VERSION_FILE: file });
}

function probeCliPage(cli, env) {
  const session = `aib-doctor-${randomUUID()}`;
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-browser-probe-'));
  const title = 'AIB browser check';
  const run = (args, timeout = commandTimeout) => spawnSync(cli, [`-s=${session}`, ...args], {
    cwd, env: { ...env, PLAYWRIGHT_MCP_BROWSER: browserName }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    timeout, windowsHide: true, shell: false,
  });
  const succeeded = (result) => !result.error && result.status === 0;
  let loaded = false;
  let cleaned = true;
  try {
    const open = run(['open', `data:text/html,<title>${title}</title><h1>${title}</h1>`, '--idle-timeout=10000'], 30_000);
    loaded = succeeded(open) && Boolean(open.stdout?.split(/\r?\n/).includes(`- Page Title: ${title}`));
  } catch {
    loaded = false;
  } finally {
    // Attempt both cleanup steps even when a prior command fails.
    for (const command of ['close', 'delete-data']) {
      try { if (!succeeded(run([command]))) cleaned = false; } catch { cleaned = false; }
    }
    try { fs.rmSync(cwd, { recursive: true, force: true }); } catch { cleaned = false; }
  }
  return loaded && cleaned ? 'PASS' : 'FAIL';
}

function browserInstallCommands({ platform = process.platform, container = false, cli = null, projectPackage = null, mode = 'managed' } = {}) {
  if (mode === 'cdp') return [{ command: 'none', args: [], display: 'Configure AIB_CDP_URL or AIB_CDP_ENDPOINT and verify the remote Chromium endpoint.' }];
  if (mode === 'electron') return [{ command: 'none', args: [], display: 'Set ELECTRON_PATH or AIB_CDP_ENDPOINT for the Electron debug endpoint, then verify it with Playwright.' }];
  const needsSystemDeps = platform === 'linux' || container;
  const browserArgs = ['install-browser', browserName];
  if (needsSystemDeps) browserArgs.push('--with-deps');
  if (cli) return [{ command: 'playwright-cli', args: browserArgs, display: `playwright-cli ${browserArgs.join(' ')}` }];
  if (projectPackage) {
    const args = ['--no-install', 'playwright', 'cli', ...browserArgs];
    return [{ command: 'npx', args, display: `npx ${args.join(' ')}` }];
  }
  return [{ command: 'playwright-cli', args: browserArgs, display: `playwright-cli ${browserArgs.join(' ')}` }];
}

export function browserInstallPlan({ context, env = process.env, mode = env.AIB_BROWSER_MODE || 'managed' } = {}) {
  const platform = env.AIB_PLATFORM || process.platform;
  const root = resolveProjectRoot({ root: context?.root, env });
  const projectPackage = packageVersion(root, ['@playwright/test', 'playwright']);
  const cli = executable(env.AIB_PLAYWRIGHT_CLI || 'playwright-cli', env, platform);
  const container = isContainer(env);
  const commands = browserInstallCommands({ platform, container, cli: cli ? 'playwright-cli' : null, projectPackage, mode });
  const npm = executable(env.AIB_NPM || 'npm', env, platform);
  const bootstrap = !cli && !projectPackage && mode === 'managed'
    ? { command: env.AIB_NPM || 'npm', args: ['install', '-g', '@playwright/cli@latest'], display: `${env.AIB_NPM || 'npm'} install -g @playwright/cli@latest`, available: Boolean(npm) }
    : null;
  const primary = commands[0];
  return {
    mode,
    platform,
    container,
    browser: browserName,
    cli: cli || null,
    playwright: projectPackage,
    bootstrap,
    commands,
    primary,
    fix: bootstrap ? `${bootstrap.display} && ${primary.display}` : primary.display,
    cachePath: cachePath(env, platform, env.HOME || os.homedir(), root)
  };
}

export async function inspectBrowser({ context, env = process.env, probe = false, launch = false } = {}) {
  const plan = browserInstallPlan({ context, env });
  const root = resolveProjectRoot({ root: context?.root, env });
  const mode = plan.mode;
  const base = { component: 'browser', provider: 'playwright-cli', mode, platform: plan.platform, container: plan.container, browser: browserName, cachePath: plan.cachePath, playwright: plan.playwright, cli: plan.cli, bootstrap: plan.bootstrap, installPlan: plan, probe: probe ? 'NOT_RUN' : 'NOT_RUN', ok: false, fix: plan.fix };
  if (mode === 'cdp' || mode === 'electron') {
    const endpoint = env.AIB_CDP_ENDPOINT || env.AIB_CDP_URL || (mode === 'electron' ? env.ELECTRON_CDP_URL : '');
    if (!endpoint) return { ...base, status: 'BLOCKED', reason: mode === 'cdp' ? 'CDP endpoint is not configured.' : 'Electron path or CDP endpoint is not configured.', fix: mode === 'cdp' ? 'Set AIB_CDP_ENDPOINT=http://127.0.0.1:9222/json/version and retry.' : 'Set ELECTRON_PATH or AIB_CDP_ENDPOINT=http://127.0.0.1:9222/json/version and retry.' };
    if (!probe) return { ...base, status: 'NOT_RUN', endpoint, reason: 'Remote browser endpoint is configured; live CDP handshake was not requested.', fix: `Run Doctor with --component=browser --check --probe to verify ${endpoint}.` };
    try {
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(5000), redirect: 'error' });
      if (!response.ok) return { ...base, status: 'FAIL', probe: 'FAIL', endpoint, reason: `CDP endpoint returned HTTP ${response.status}.`, fix: `Start the browser with remote debugging enabled and retry ${endpoint}.` };
      const value = await response.json();
      if (!value?.webSocketDebuggerUrl && !value?.Browser) return { ...base, status: 'FAIL', probe: 'FAIL', endpoint, reason: 'CDP endpoint did not return a browser version response.', fix: `Start a Chromium or Electron debug endpoint and retry ${endpoint}.` };
      return { ...base, status: 'PASS', probe: 'PASS', ok: true, endpoint, browserVersion: value.Browser || null, reason: 'CDP browser endpoint responded with a valid version payload.' };
    } catch (error) { return { ...base, status: 'BLOCKED', probe: 'FAIL', endpoint, reason: `CDP handshake failed: ${error.code || error.name || 'unreachable'}.`, fix: `Start the remote browser and retry ${endpoint}.` }; }
  }
  if (!plan.playwright && !plan.cli) return { ...base, status: 'BLOCKED', reason: 'Neither a project Playwright package nor playwright-cli is installed.', packageRequired: true, packageInstall: plan.bootstrap };
  const runner = plan.cli ? { command: plan.cli, args: ['--version'] } : { command: executable(env.AIB_NPX || 'npx', env, plan.platform), args: ['--no-install', 'playwright', '--version'] };
  const cliVersion = runVersion(runner.command, runner.args, root, env);
  if (!runner.command || cliVersion.status !== 'PASS') return { ...base, status: 'BLOCKED', cliVersion: cliVersion.version, reason: 'Playwright CLI could not report a version.', fix: plan.fix };
  const requirement = resolveChromiumRequirement([plan.cli, plan.playwright?.manifest]);
  const upgradeCommand = 'Update the resolved Playwright CLI/package via its original installation channel, then ' + plan.primary.display;
  const requiredBrowserVersion = requirement?.version || null;
  const requiredBrowserRevision = requirement?.revision || null;
  const minimumBrowserVersion = env.AIB_CHROMIUM_MIN_VERSION || null;
  const policy = { requiredBrowserVersion, requiredBrowserRevision, minimumBrowserVersion, upgradeCommand };
  if (!requirement) return { ...base, ...policy, status: 'BLOCKED', cliVersion: cliVersion.version, reason: 'Cannot resolve the installed Playwright driver browser version requirement. Update/repair the CLI package.', fix: upgradeCommand };
  if (minimumBrowserVersion && (compareBrowserVersions(requirement.version, minimumBrowserVersion) === null || compareBrowserVersions(requirement.version, minimumBrowserVersion) < 0)) {
    return { ...base, ...policy, status: 'BLOCKED', cliVersion: cliVersion.version, reason: 'The Playwright driver Chromium version is below the configured minimum or the minimum is invalid.', fix: upgradeCommand, updateRequired: true };
  }
  const explicit = env.AIB_PLAYWRIGHT_BROWSER_EXECUTABLE;
  const rawCandidates = explicit ? [explicit] : [requirement.executablePath, ...browserCandidates(plan.cachePath, plan.platform)];
  const candidates = [...new Set(rawCandidates.filter(Boolean).filter(file => path.isAbsolute(file)))];
  let executablePath = null;
  let binaryVersion = null;
  let firstDetected = null;
  for (const file of candidates) {
    try { if (!fs.statSync(file).isFile()) continue; } catch { continue; }
    const detected = runBrowserVersion(file, root, env, plan.platform);
    if (!firstDetected) firstDetected = { browserPath: file, browserVersion: detected.version, binaryVersionStatus: detected.status };
    if (detected.status !== 'PASS' || compareBrowserVersions(detected.version, requirement.version) !== 0) continue;
    executablePath = file;
    binaryVersion = detected;
    break;
  }
  if (!executablePath) return { ...base, ...policy, ...firstDetected, status: 'BLOCKED', cliVersion: cliVersion.version,
    reason: firstDetected ? `Chromium ${firstDetected.browserVersion || 'unknown'} does not meet Playwright-required ${requirement.version} (revision ${requirement.revision}).` : `Required Chromium ${requirement.version} is missing from ${plan.cachePath}. No runtime download was attempted.`,
    updateRequired: true, fix: explicit ? 'Remove or correct AIB_PLAYWRIGHT_BROWSER_EXECUTABLE; ' + plan.primary.display : plan.primary.display };
  const launchProbe = launch && plan.cli ? probeCliPage(plan.cli, env) : 'NOT_RUN';
  const inspected = { ...base, ...policy, versionStatus: 'MATCHED', updateRequired: false, playwrightVersion: plan.playwright?.version || null, cliVersion: cliVersion.version, browserPath: executablePath, browserVersion: binaryVersion.version, probe: launch ? launchProbe : binaryVersion.status, launchProbe };
  if (launchProbe === 'FAIL') {
    return { ...inspected, status: 'FAIL', reason: 'Playwright CLI could not load the isolated page or complete session cleanup.' };
  }
  if (launch && launchProbe === 'NOT_RUN') {
    return { ...inspected, status: 'NOT_RUN', reason: 'The installed Playwright package has no standalone Playwright CLI session to verify.' };
  }
  return { ...inspected, status: 'PASS', ok: true, reason: launch
    ? 'Playwright CLI loaded the isolated page and completed session cleanup.'
    : 'Playwright CLI and Chromium binary are present. No runtime download was attempted.' };
}

export async function executeBrowserInstall({ context, env = process.env, mode = env.AIB_BROWSER_MODE || 'managed' } = {}) {
  let plan = browserInstallPlan({ context, env, mode });
  if (mode === 'cdp' || mode === 'electron') return { status: 'BLOCKED', error: true, changed: false, executed: false, reason: 'Remote browser modes are configured by the host, not installed by Doctor.', plan };
  const current = await inspectBrowser({ context, env, probe: true, launch: false });
  if (current.ok) {
    const verified = await inspectBrowser({ context, env, probe: true, launch: true });
    if (verified.ok) return { status: 'PASS', error: false, changed: false, executed: false, plan, inspection: verified, reason: 'Matching Chromium runtime already installed; no download needed.' };
  }
  if (current.minimumBrowserVersion && current.requiredBrowserVersion && (compareBrowserVersions(current.requiredBrowserVersion, current.minimumBrowserVersion) ?? -1) < 0) return { status: 'BLOCKED', error: true, changed: false, executed: false, plan, inspection: current, reason: current.reason };
  const run = (candidate, currentPlan) => {
    const commandPath = (candidate.command === 'playwright-cli' ? currentPlan.cli : null) || executable(candidate.command, env, currentPlan.platform) || (candidate.command === 'npx' ? candidate.command : null);
    if (!commandPath) return { status: 'BLOCKED', error: true, changed: false, executed: false, reason: 'INSTALLER_NOT_FOUND', plan: currentPlan, command: candidate };
    const result = spawnSync(commandPath, candidate.args, { cwd: resolveProjectRoot({ root: context?.root, env }), env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 180_000, windowsHide: true, shell: false });
    if (result.error || result.status !== 0) return { status: 'FAIL', error: true, changed: false, executed: true, exitCode: result.status, reason: result.error?.code || `INSTALL_FAILED_${result.status}`, plan: currentPlan, command: candidate };
    return { result };
  };
  let executed = false;
  if (plan.bootstrap) {
    if (!plan.bootstrap.available) return { status: 'BLOCKED', error: true, changed: false, executed: false, reason: 'INSTALLER_NOT_FOUND', plan, command: plan.bootstrap };
    const bootstrapResult = run(plan.bootstrap, plan);
    if (bootstrapResult.status) return bootstrapResult;
    executed = true;
    plan = browserInstallPlan({ context, env, mode });
  }
  const install = run(plan.primary, plan);
  if (install.status) return install;
  executed = true;
  const inspection = await inspectBrowser({ context, env, probe: true, launch: true });
  return { status: inspection.ok ? 'PASS' : 'BLOCKED', error: !inspection.ok, changed: inspection.ok, executed, exitCode: 0, plan, command: plan.primary, inspection, reason: inspection.ok ? 'Explicit browser installation completed and verification passed.' : 'Installer completed but browser verification is still blocked. Check the reported fix command.' };
}

export function writeBrowserRecord({ context, env = process.env, result } = {}) {
  const root = resolveProjectRoot({ root: context?.root, env });
  const file = runtimePath(root, 'browser.json');
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, JSON.stringify({ schemaVersion: 1, recordedAt: new Date().toISOString(), ...result }, null, 2) + '\n', { mode: 0o600 });
  return file;
}
