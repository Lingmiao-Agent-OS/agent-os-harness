import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function readJSON(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

function versionParts(value) {
  if (typeof value !== 'string') return null;
  const match = value.match(/^(\d+(?:\.\d+){0,3})(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/);
  if (!match) return null;
  const core = match[1].split('.').map(Number);
  const prerelease = match[2]?.split('.') || [];
  if (core.some(part => !Number.isSafeInteger(part)) || prerelease.some(part => /^0\d+$/.test(part))) return null;
  return { core, prerelease };
}

export function compareVersions(left, right) {
  const a = versionParts(left);
  const b = versionParts(right);
  if (!a || !b) return null;
  for (let index = 0; index < Math.max(a.core.length, b.core.length); index += 1) {
    const x = a.core[index] || 0;
    const y = b.core[index] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  if (!a.prerelease.length && b.prerelease.length) return 1;
  if (a.prerelease.length && !b.prerelease.length) return -1;
  for (let index = 0; index < Math.max(a.prerelease.length, b.prerelease.length); index += 1) {
    const x = a.prerelease[index], y = b.prerelease[index];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    const xNumeric = /^\d+$/.test(x), yNumeric = /^\d+$/.test(y);
    if (xNumeric && yNumeric) return BigInt(x) > BigInt(y) ? 1 : -1;
    if (xNumeric !== yNumeric) return xNumeric ? -1 : 1;
    return x > y ? 1 : -1;
  }
  return 0;
}

function records(value) {
  if (!value || typeof value !== 'object') return [];
  const source = value.plugins && typeof value.plugins === 'object' ? value.plugins : value;
  return Object.entries(source).flatMap(([id, item]) => {
    const list = Array.isArray(item) ? item : [item];
    return list.filter((entry) => entry && typeof entry === 'object').map((entry) => ({ id, ...entry }));
  });
}

function findInstalled(value, pluginName) {
  return records(value).find((entry) => entry.id === pluginName || entry.id.startsWith(pluginName + '@') || entry.name === pluginName) || null;
}

function findCatalogEntry(value, pluginName) {
  const entries = Array.isArray(value?.plugins) ? value.plugins : value?.plugins && typeof value.plugins === 'object' ? Object.values(value.plugins) : [];
  return entries.find((entry) => entry && typeof entry === 'object' && (entry.name === pluginName || entry.id === pluginName)) || null;
}

function marketplaceName(id, pluginName) {
  return id.startsWith(pluginName + '@') ? id.slice(pluginName.length + 1) : null;
}

export function inspectHostUpdate({ context, manifest } = {}) {
  const pluginName = manifest?.name;
  const currentVersion = manifest?.version;
  const base = {
    component: 'harness',
    host: context?.host || 'unknown',
    plugin: pluginName || null,
    currentVersion: currentVersion || null,
    status: 'NOT_RUN',
    restartRequired: true,
  };
  if (!pluginName || !currentVersion) return { ...base, reason: 'The installed plugin manifest has no valid name or version.' };
  if (context.host !== 'claude') return { ...base, reason: 'This host does not expose a verified local marketplace update catalog.' };

  const pluginsRoot = path.join(context.hostRoot, 'plugins');
  const installed = readJSON(path.join(pluginsRoot, 'installed_plugins.json'));
  const record = findInstalled(installed, pluginName);
  if (!record) return { ...base, reason: 'Claude Code has no installed-plugin record for this AIB package.' };

  const id = record.id || pluginName + '@unknown';
  const origin = marketplaceName(id, pluginName);
  if (!origin) return { ...base, pluginId: id, reason: 'The plugin is not installed from a named marketplace.' };

  const known = readJSON(path.join(pluginsRoot, 'known_marketplaces.json'));
  const marketplace = known?.[origin];
  const location = marketplace?.installLocation;
  if (!location) return { ...base, pluginId: id, source: origin, reason: 'The marketplace checkout location is unavailable.' };

  const catalog = readJSON(path.join(location, '.claude-plugin', 'marketplace.json')) || readJSON(path.join(location, 'marketplace.json'));
  const entry = findCatalogEntry(catalog, pluginName);
  const singlePluginCatalog = Array.isArray(catalog?.plugins) && catalog.plugins.length === 1;
  const availableVersion = entry?.version || (singlePluginCatalog ? catalog?.version : null);
  if (!availableVersion) return { ...base, pluginId: id, source: origin, reason: 'The cached marketplace catalog has no version for this plugin.' };

  const comparison = compareVersions(availableVersion, currentVersion);
  if (comparison === null) return { ...base, pluginId: id, source: origin, availableVersion, reason: 'The current or available version is not valid semantic version data.' };

  const common = {
    ...base,
    pluginId: id,
    source: origin,
    availableVersion,
    marketplaceUpdatedAt: marketplace.lastUpdated || null,
    upgradeCommand: 'claude plugin update ' + id,
  };
  if (comparison > 0) return { ...common, status: 'AVAILABLE', reason: 'A newer Harness version ' + availableVersion + ' is available.' };
  return { ...common, status: 'CURRENT', reason: 'The cached marketplace catalog matches the installed Harness version.' };
}


export function applyHostUpdate({ context, manifest, env = process.env, timeoutMs = 30000 } = {}) {
  const report = inspectHostUpdate({ context, manifest });
  if (report.status !== 'AVAILABLE') return { ...report, attempted: false };

  const executable = env.AIB_CLAUDE_BIN || 'claude';
  let result;
  try {
    result = spawnSync(executable, ['plugin', 'update', report.pluginId], {
      cwd: context?.root || process.cwd(),
      env: { ...env },
      encoding: 'utf8',
      timeout: timeoutMs,
      windowsHide: true,
      shell: false,
      stdio: ['ignore', 'ignore', 'ignore'],
    });
  } catch (error) {
    return {
      ...report,
      status: 'BLOCKED',
      attempted: true,
      reason: 'Automatic Harness update could not start.',
      errorCode: error.code || 'HOST_UPDATE_START_FAILED',
    };
  }

  if (result.error) {
    return {
      ...report,
      status: 'BLOCKED',
      attempted: true,
      reason: result.error.code === 'ETIMEDOUT'
        ? 'Automatic Harness update timed out.'
        : 'Automatic Harness update could not start.',
      errorCode: result.error.code || 'HOST_UPDATE_FAILED',
    };
  }

  if (result.status !== 0) {
    return {
      ...report,
      status: 'BLOCKED',
      attempted: true,
      reason: 'The host plugin manager rejected the automatic Harness update.',
      exitCode: result.status,
    };
  }

  return {
    ...report,
    status: 'UPDATED',
    attempted: true,
    reason: 'Harness update started through the host plugin manager. Restart the host to load the new version.',
  };
}
