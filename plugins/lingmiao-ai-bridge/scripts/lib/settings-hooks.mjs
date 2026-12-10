import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const digest = (value) => crypto.createHash('sha256').update(value).digest('hex');
const knownPluginKeys = new Set(['aib', 'aib@lingmiaoai', 'aib@lingmiao-ai-bridge', 'lingmiao-ai-bridge']);
const readLocal = (file) => {
  try {
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('UNSAFE_SETTINGS_FILE');
    return { exists: true, text: fs.readFileSync(file, 'utf8'), mode: stat.mode & 0o777 };
  } catch (error) {
    if (error.code === 'ENOENT') return { exists: false, text: '', mode: 0o600 };
    throw error;
  }
};
const safeJSON = (text) => {
  try {
    const value = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('INVALID_SETTINGS');
    return value;
  } catch (error) {
    if (error.message === 'INVALID_SETTINGS') throw error;
    throw new Error('INVALID_SETTINGS');
  }
};
const settingsFile = (context) => path.join(context.hostRoot, 'settings.json');
const normalizeCommandPath = (command) => typeof command === 'string' ? command.replaceAll('\\', '/') : '';
const isAibOwnedPath = (command, context) => {
  const normalized = normalizeCommandPath(command);
  const root = path.resolve(context.pluginRoot).replaceAll('\\', '/');
  const exactPluginRoot = normalized === root || normalized.startsWith(root + '/');
  const knownInstall = /(?:^|\/)(?:old\/aib|plugins\/cache\/lingmiaoai\/aib|\.claude\/plugins\/aib|\.codex\/plugins\/aib|\.cursor\/plugins\/aib|lingmiao-ai-bridge)(?:\/|$)/.test(normalized);
  return exactPluginRoot || knownInstall;
};
const isAibStatusLine = (value, context) => {
  const command = value && typeof value === 'object' && value.type === 'command' ? value.command : '';
  return typeof command === 'string'
    && /(?:claude-hud-statusline|aib-statusline)\.mjs(?:["'\s]|$)/.test(command)
    && isAibOwnedPath(command, context);
};
const isAibHookCommand = (command, context) => {
  if (typeof command !== 'string' || /dispatch\.mjs(?:["'\s]|$)/.test(command) === false) return false;
  return isAibOwnedPath(command, context);
};
const clone = (value) => JSON.parse(JSON.stringify(value));

function readSettings(context) {
  const file = settingsFile(context);
  const local = readLocal(file);
  if (!local.exists) return { file, ...local, value: {}, hash: digest('') };
  return { file, ...local, value: safeJSON(local.text), hash: digest(local.text) };
}

function scanHooks(value, context) {
  if (value.hooks === undefined) return { matches: [], malformed: false };
  if (!value.hooks || typeof value.hooks !== 'object' || Array.isArray(value.hooks)) return { matches: [], malformed: true };
  const matches = [];
  for (const [event, groups] of Object.entries(value.hooks)) {
    if (!Array.isArray(groups)) return { matches: [], malformed: true };
    for (let groupIndex = 0; groupIndex < groups.length; groupIndex += 1) {
      const group = groups[groupIndex];
      if (!group || typeof group !== 'object' || Array.isArray(group) || !Array.isArray(group.hooks)) return { matches: [], malformed: true };
      for (let hookIndex = 0; hookIndex < group.hooks.length; hookIndex += 1) {
        const hook = group.hooks[hookIndex];
        if (hook && isAibHookCommand(hook.command, context)) {
          matches.push({ path: 'hooks.' + event + '[' + groupIndex + '].hooks[' + hookIndex + ']', event, groupIndex, hookIndex, kind: 'dispatcher' });
        }
      }
    }
  }
  return { matches, malformed: false };
}

function scanSettings(value, context) {
  const matches = [];
  if (value.enabledPlugins && typeof value.enabledPlugins === 'object' && !Array.isArray(value.enabledPlugins)) {
    for (const key of Object.keys(value.enabledPlugins)) if (knownPluginKeys.has(key)) matches.push({ path: 'enabledPlugins.' + key, kind: 'plugin-enable' });
  }
  if (isAibStatusLine(value.statusLine, context)) matches.push({ path: 'statusLine', kind: 'status-line' });
  return { matches, malformed: false };
}

function labels(mode) {
  return { component: mode === 'hooks' ? 'hooks' : 'settings', operation: mode === 'hooks' ? 'reset-hooks' : 'reset-settings' };
}

function inspect(context, mode) {
  const label = labels(mode);
  if (context.host !== 'claude') {
    return { ...label, mode, status: 'NOT_RUN', ok: false, changed: false, executed: false, target: settingsFile(context), reason: 'Claude settings ownership is not verified for this host; no settings or hooks were changed.' };
  }
  try {
    const current = readSettings(context);
    if (!current.exists) return { ...label, mode, status: 'PASS', ok: true, changed: false, executed: false, target: current.file, matches: [], reason: 'The selected Claude settings file does not exist; nothing requires reset.' };
    const scan = mode === 'hooks' ? scanHooks(current.value, context) : scanSettings(current.value, context);
    if (scan.malformed) return { ...label, mode, status: 'BLOCKED', ok: false, changed: false, executed: false, target: current.file, reason: 'The selected settings structure is not safely recognizable; no reset was attempted.' };
    const matches = scan.matches;
    const plan = {
      scope: 'host-user-' + mode,
      target: current.file,
      preserve: mode === 'hooks'
        ? 'All non-AIB hooks, settings fields, permissions, credentials and third-party plugin registrations.'
        : 'All non-AIB settings, hooks, permissions, credentials and third-party plugin registrations.',
      diff: { removed: matches.map((item) => ({ path: item.path, value: '<redacted AIB-owned value>' })), added: [], count: matches.length },
      backup: 'A private full-settings backup is written only after confirmation and before the atomic replacement.',
      restart: 'Restart the affected host session after a successful reset.',
      rollback: 'Use the reported private backup with the matching restore action; concurrent edits block restore.'
    };
    const noun = mode === 'hooks' ? 'hook registration(s)' : 'settings entr(y/ies)';
    return { ...label, mode, status: matches.length ? 'SETUP_REQUIRED' : 'PASS', ok: !matches.length, changed: false, executed: false, target: current.file, matches, plan, reason: matches.length ? 'Found ' + matches.length + ' identifiable AIB-owned ' + noun + '.' : 'No identifiable AIB-owned ' + (mode === 'hooks' ? 'hook registrations' : 'settings') + ' were found.' };
  } catch (error) {
    return { ...label, mode, status: 'BLOCKED', ok: false, changed: false, executed: false, target: settingsFile(context), reason: error.message || 'SETTINGS_READ_FAILED' };
  }
}

function nextValue(current, mode, context) {
  const value = clone(current.value);
  if (mode === 'hooks') {
    const nextHooks = {};
    for (const [event, groups] of Object.entries(value.hooks || {})) {
      const keptGroups = [];
      for (const group of groups) {
        const keptHooks = group.hooks.filter((hook) => !isAibHookCommand(hook.command, context));
        if (keptHooks.length) keptGroups.push({ ...group, hooks: keptHooks });
      }
      if (keptGroups.length) nextHooks[event] = keptGroups;
    }
    if (Object.keys(nextHooks).length) value.hooks = nextHooks;
    else delete value.hooks;
  } else {
    if (value.enabledPlugins && typeof value.enabledPlugins === 'object' && !Array.isArray(value.enabledPlugins)) {
      for (const key of knownPluginKeys) delete value.enabledPlugins[key];
      if (!Object.keys(value.enabledPlugins).length) delete value.enabledPlugins;
    }
    if (isAibStatusLine(value.statusLine, context)) delete value.statusLine;
  }
  return value;
}

function privateDirectory(directory) {
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (process.platform !== 'win32') fs.chmodSync(directory, 0o700);
}

function atomicWrite(file, text, mode, expectedHash) {
  const current = readLocal(file);
  if (digest(current.text) !== expectedHash) throw new Error('SETTINGS_CONCURRENT_CHANGE');
  const temp = file + '.' + process.pid + '.' + crypto.randomUUID() + '.tmp';
  fs.writeFileSync(temp, text, { flag: 'wx', mode });
  try {
    if (process.platform !== 'win32') fs.chmodSync(temp, mode);
    fs.renameSync(temp, file);
  } finally {
    try { fs.unlinkSync(temp); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
}

function saveBackup(context, current, mode, postHash) {
  const id = Date.now() + '-' + crypto.randomUUID();
  const directory = path.join(context.dataDir, 'settings-hooks-backups');
  privateDirectory(directory);
  const file = path.join(directory, id + '.json');
  const record = { schemaVersion: 1, owner: 'aib', kind: 'host-' + mode, id, target: current.file, host: context.host, previousHash: current.hash, postHash, mode: current.mode, existed: current.exists, text: current.exists ? current.text : null, createdAt: new Date().toISOString() };
  fs.writeFileSync(file, JSON.stringify(record, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  return { id, file };
}

function readBackup(context, mode, id) {
  if (!/^\d+-[a-f0-9-]+$/.test(id || '')) throw new Error('INVALID_BACKUP_ID');
  const file = path.join(context.dataDir, 'settings-hooks-backups', id + '.json');
  const record = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (record.schemaVersion !== 1 || record.owner !== 'aib' || record.kind !== 'host-' + mode || record.target !== settingsFile(context) || record.host !== context.host) throw new Error('BACKUP_TARGET_MISMATCH');
  if ((record.text !== null && typeof record.text !== 'string') || (record.text !== null && digest(record.text) !== record.previousHash)) throw new Error('INVALID_BACKUP_CONTENT');
  return { file, ...record };
}

export function inspectSettingsReset(context, { mode = 'settings' } = {}) {
  return inspect(context, mode);
}

export function manageSettingsReset({ context, mode = 'settings', confirm = false } = {}) {
  const before = inspect(context, mode);
  const base = { ...labels(mode), mode, changed: false, executed: false, plan: before.plan, reason: before.reason };
  if (before.status === 'NOT_RUN' || before.status === 'BLOCKED' || before.status === 'PASS') return { ...base, ...before, error: before.status === 'BLOCKED' };
  if (!confirm) return { ...base, status: 'planned', inspection: before };
  try {
    const current = readSettings(context);
    const next = nextValue(current, mode, context);
    const text = JSON.stringify(next, null, 2) + '\n';
    const postHash = digest(text);
    const backup = saveBackup(context, current, mode, postHash);
    atomicWrite(current.file, text, current.mode, current.hash);
    const after = inspect(context, mode);
    return { ...base, status: after.status === 'PASS' ? 'PASS' : 'FAIL', ok: after.status === 'PASS', changed: true, executed: true, backupId: backup.id, backupPath: backup.file, inspection: after, reason: after.status === 'PASS' ? 'Only identifiable AIB-owned settings were reset and the resulting file was rechecked.' : 'Reset completed but post-check did not pass.' };
  } catch (error) {
    return { ...base, status: 'FAIL', error: true, executed: true, reason: error.message || 'SETTINGS_RESET_FAILED' };
  }
}

export function restoreSettingsReset({ context, mode = 'settings', backupId, confirm = false } = {}) {
  const base = { ...labels(mode), mode, operation: mode === 'hooks' ? 'restore-hooks' : 'restore-settings', changed: false, executed: false, backupId };
  try {
    const backup = readBackup(context, mode, backupId);
    const current = readSettings(context);
    const currentHash = current.exists ? current.hash : digest('');
    const plan = { scope: 'host-user-' + mode, target: current.file, preserve: 'Stop if the settings file changed since the reset; no unrelated content is overwritten.', diff: { restore: '<redacted private backup>', previousHash: backup.previousHash, currentHash }, rollback: 'A new private backup is created by the next reset if needed.' };
    if (currentHash !== backup.postHash) return { ...base, status: 'BLOCKED', error: true, plan, reason: 'SETTINGS_CHANGED_SINCE_RESET' };
    if (!confirm) return { ...base, status: 'planned', plan };
    if (backup.text === null) fs.rmSync(current.file, { force: true });
    else atomicWrite(current.file, backup.text, backup.mode, currentHash);
    const after = inspect(context, mode);
    const verified = readSettings(context).hash === backup.previousHash;
    return { ...base, status: verified ? 'PASS' : 'FAIL', ok: verified, changed: true, executed: true, plan, inspection: after, reason: verified ? 'The private settings backup was restored byte-for-byte and the result was rechecked.' : 'Restore completed but the restored bytes did not match the private backup.' };
  } catch (error) {
    return { ...base, status: 'BLOCKED', error: true, reason: error.code || error.message || 'SETTINGS_RESTORE_FAILED' };
  }
}
