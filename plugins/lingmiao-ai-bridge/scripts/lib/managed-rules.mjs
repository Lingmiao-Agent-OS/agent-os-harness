import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { resolveProjectRoot } from './project-storage.mjs';

const P0 = { start: '<!-- AIB_MANAGED_P0_START -->', end: '<!-- AIB_MANAGED_P0_END -->', version: 'AIB_RULE_VERSION' };
const PROJECT = { start: '<!-- AIB_PROJECT_RULES_START -->', end: '<!-- AIB_PROJECT_RULES_END -->', version: 'AIB_PROJECT_RULE_VERSION' };
const digest = (value) => crypto.createHash('sha256').update(value).digest('hex');
const fail = (code) => { const error = new Error(code); error.code = code; throw error; };
const markerValue = (block, label) => block.match(new RegExp(`<!-- ${label}:\\s*([^\\s]+)\\s*-->`))?.[1] || '';

export function ruleFingerprint(block) {
  return digest(block.replace(/\r\n/g, '\n').trim().replace(/<!-- AIB_RULE_HASH:[^\n]*?-->\n?/g, ''));
}

function readFile(file) {
  try {
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink()) fail('UNSAFE_FILE_TYPE');
    return { text: fs.readFileSync(file, 'utf8'), exists: true, mode: stat.mode & 0o777 };
  } catch (error) {
    if (error.code === 'ENOENT') return { text: '', exists: false, mode: 0o600 };
    throw error;
  }
}

function readJSON(file) {
  const { text, exists } = readFile(file);
  if (!exists) return null;
  try { return JSON.parse(text); } catch { return fail('INVALID_METADATA'); }
}

function canonicalTarget(file) {
  const absolute = path.resolve(file);
  if (fs.existsSync(absolute) && fs.lstatSync(absolute).isSymbolicLink()) fail('SYMLINK_TARGET');
  let ancestor = path.dirname(absolute);
  const suffix = [path.basename(absolute)];
  while (!fs.existsSync(ancestor)) {
    suffix.unshift(path.basename(ancestor));
    const next = path.dirname(ancestor);
    if (next === ancestor) break;
    ancestor = next;
  }
  return path.join(fs.realpathSync(ancestor), ...suffix);
}

function blockIn(text, markers) {
  const starts = text.split(markers.start).length - 1;
  const ends = text.split(markers.end).length - 1;
  if (!starts && !ends) return { kind: 'missing', block: '', start: -1, end: -1 };
  if (starts !== 1 || ends !== 1) return { kind: 'ambiguous', block: '' };
  const start = text.indexOf(markers.start);
  const end = text.indexOf(markers.end) + markers.end.length;
  if (end < start + markers.start.length) return { kind: 'ambiguous', block: '' };
  return { kind: 'owned', block: text.slice(start, end), start, end };
}

function newer(next, previous) {
  const valid = /^\d+(?:\.\d+){0,3}$/;
  if (!valid.test(next || '') || !valid.test(previous || '')) return false;
  const a = next.split('.').map(Number), b = previous.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
}

export function resolveRuleContext({ pluginRoot, root = process.cwd(), host, env = process.env } = {}) {
  root = resolveProjectRoot({ root, env });
  const selectedHost = host || env.AIB_HOST || (env.CODEX_HOME ? 'codex' : env.CLAUDE_CONFIG_DIR ? 'claude' : env.CURSOR_CONFIG_DIR ? 'cursor' : 'claude');
  if (!['claude', 'codex', 'cursor'].includes(selectedHost)) fail('UNSUPPORTED_HOST');
  const home = env.HOME || env.USERPROFILE || os.homedir();
  const hostRoot = path.resolve(selectedHost === 'codex' ? env.CODEX_HOME || path.join(home, '.codex') : selectedHost === 'cursor' ? env.CURSOR_CONFIG_DIR || path.join(home, '.cursor') : env.CLAUDE_CONFIG_DIR || path.join(home, '.claude'));
  const fileName = selectedHost === 'claude' ? 'CLAUDE.md' : 'AGENTS.md';
  // Cursor does not document a native user AGENTS.md carrier. Its hooks inject
  // this explicitly AIB-owned baseline into session context instead.
  const target = canonicalTarget(env.AIB_RULES_FILE || (selectedHost === 'cursor' ? path.join(hostRoot, 'aib', 'user-p0.md') : path.join(hostRoot, fileName)));
  const projectTarget = canonicalTarget(env.AIB_PROJECT_RULES_FILE || path.join(root, fs.existsSync(path.join(root, 'AGENTS.md')) || selectedHost !== 'claude' ? 'AGENTS.md' : 'CLAUDE.md'));
  const dataDir = path.resolve(env.AIB_DATA_DIR || path.join(hostRoot, 'aib'));
  return { pluginRoot: path.resolve(pluginRoot), root: path.resolve(root), host: selectedHost, carrier: selectedHost === 'cursor' ? 'session-context' : 'host-user-rules', hostRoot, target, projectTarget, dataDir };
}

function scopeContext(context, scope = 'user') {
  if (!['user', 'project'].includes(scope)) fail('INVALID_SCOPE');
  const target = scope === 'user' ? context.target : context.projectTarget;
  const key = `${scope}-${digest(`${context.host}\0${target}`).slice(0, 32)}`;
  return { ...context, scope, target, markers: scope === 'user' ? P0 : PROJECT, key, recordFile: path.join(context.dataDir, 'rules', `${key}.json`), backupDir: path.join(context.dataDir, 'backups', key), lockFile: `${target}.aib-lock` };
}

function sourceFor(context) {
  const file = path.join(context.pluginRoot, 'rules', context.scope === 'user' ? 'aib-user-p0.md' : 'project-p1-p2.template.md');
  const source = readFile(file);
  const found = blockIn(source.text, context.markers);
  if (found.kind !== 'owned') fail('INVALID_RULE_SOURCE');
  const version = markerValue(found.block, context.markers.version);
  const hash = ruleFingerprint(found.block);
  if (!version || (context.scope === 'user' && markerValue(found.block, 'AIB_RULE_HASH') !== hash)) fail('INVALID_RULE_SOURCE');
  const manifest = readJSON(path.join(context.pluginRoot, '.claude-plugin', 'plugin.json'));
  if (!manifest || typeof manifest.version !== 'string') fail('INVALID_PLUGIN_MANIFEST');
  return { block: found.block, version, hash, pluginVersion: manifest.version };
}

function snapshot(context) {
  const current = readFile(context.target);
  const found = blockIn(current.text, context.markers);
  const record = readJSON(context.recordFile);
  if (record && (record.schemaVersion !== 1 || record.target !== context.target || record.host !== context.host || record.scope !== context.scope || record.owner !== 'aib')) fail('METADATA_TARGET_MISMATCH');
  return { ...current, ...found, fullHash: digest(current.text), record };
}

function baselineDetails(context) {
  const scoped = scopeContext(context);
  const source = sourceFor(scoped);
  const current = snapshot(scoped);
  const currentVersion = markerValue(current.block, P0.version);
  const currentHash = current.block ? ruleFingerprint(current.block) : '';
  const recordedHash = markerValue(current.block, 'AIB_RULE_HASH');
  const owned = current.kind === 'owned' || Boolean(current.record);
  const previousVersion = current.record?.rulesetVersion || currentVersion;
  const upgradeEligible = current.kind !== 'ambiguous' && owned && (newer(source.version, previousVersion) || newer(source.pluginVersion, current.record?.pluginVersion));
  let status = 'drift';
  if (current.kind === 'ambiguous') status = 'ambiguous';
  else if (current.kind === 'missing') status = current.text && !current.record ? 'unmanaged' : 'missing';
  else if (currentVersion === source.version && currentHash === source.hash && recordedHash === source.hash) status = 'current';
  else if (upgradeEligible) status = 'upgrade_required';
  return { scoped, source, current, state: { status, target: scoped.target, host: scoped.host, requiredVersion: source.version, requiredHash: source.hash, pluginVersion: source.pluginVersion, currentVersion, currentHash, recordedHash, sourceValid: true, owned, upgradeEligible, detail: status === 'current' ? 'Managed block content and fingerprint match the shipped baseline.' : 'Inspect or migrate only the identified AIB block; unrelated content is preserved.' } };
}

export function inspectBaseline(context) {
  try { return baselineDetails(context).state; }
  catch (error) { return { status: 'error', target: context.target, host: context.host, sourceValid: false, upgradeEligible: false, detail: error.code || 'RULE_READ_FAILED' }; }
}

export function baselineFallback(context, state = inspectBaseline(context)) {
  if (state.status === 'current' && context.carrier !== 'session-context') return '';
  let body;
  try { body = sourceFor(scopeContext(context)).block.replace(/<!--[^]*?-->/g, '').trim(); }
  catch { body = 'Preserve user changes, credentials, permissions, and factual integrity. Do not invent evidence. Do not overwrite formal task state. High-risk or irreversible actions require authorization.'; }
  return `AIB P0 baseline (${state.status}${state.status === 'current' ? '; session-context carrier' : '; file repair remains pending'}):\n${body}\nAIB 托管区块会在 SessionStart 自动同步；非 AIB 内容、歧义内容或写入失败仍需 /aib:doctor 处理。`;
}

function privateDirectory(directory) {
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const stat = fs.lstatSync(directory);
  if (!stat.isDirectory() || stat.isSymbolicLink()) fail('UNSAFE_METADATA_DIRECTORY');
  if (process.platform !== 'win32') fs.chmodSync(directory, 0o700);
}

function atomicWrite(file, text, { mode = 0o600, expected } = {}) {
  const temp = `${file}.${process.pid}.${crypto.randomUUID()}.tmp`;
  let fd;
  try {
    fd = fs.openSync(temp, 'wx', mode);
    fs.writeFileSync(fd, text, 'utf8');
    fs.fsyncSync(fd);
    fs.closeSync(fd); fd = undefined;
    if (expected !== undefined && digest(readFile(file).text) !== expected) fail('CONCURRENT_CHANGE');
    fs.renameSync(temp, file);
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
    try { fs.unlinkSync(temp); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
}

function privateJSON(file, value) {
  privateDirectory(path.dirname(file));
  atomicWrite(file, JSON.stringify(value, null, 2) + '\n');
}

function withLock(context, fn) {
  fs.mkdirSync(path.dirname(context.target), { recursive: true, mode: 0o700 });
  const token = crypto.randomUUID();
  let fd;
  try { fd = fs.openSync(context.lockFile, 'wx', 0o600); }
  catch (error) { if (error.code === 'EEXIST') fail('RULES_LOCKED'); throw error; }
  try {
    fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, token, createdAt: new Date().toISOString() }));
    fs.closeSync(fd); fd = undefined;
    return fn();
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
    // Never unlink a lock that another process has replaced.
    try { if (JSON.parse(fs.readFileSync(context.lockFile, 'utf8')).token === token) fs.unlinkSync(context.lockFile); } catch { /* A failed cleanup never authorizes deleting another lock. */ }
  }
}

function replaceBlock(current, block) {
  if (current.kind === 'ambiguous') fail('AMBIGUOUS_MANAGED_BLOCK');
  if (current.kind === 'owned') return current.text.slice(0, current.start) + (block || '') + current.text.slice(current.end);
  if (block === null) return current.text;
  return current.text + (current.text && !current.text.endsWith('\n') ? '\n' : '') + block + '\n';
}

function preview(context, current, nextBlock, version, hash) {
  return { scope: context.scope, target: context.target, host: context.host, managedBlockOnly: true, preserve: 'All content outside the AIB managed block.', before: { version: markerValue(current.block, context.markers.version), actualHash: current.block ? ruleFingerprint(current.block) : null }, after: { version, actualHash: hash }, diff: { removed: current.block ? `${current.block.split('\n').length} managed-block lines (content redacted)` : 'no managed block', added: nextBlock ? `${nextBlock.split('\n').length} managed-block lines (content redacted)` : 'no managed block' } };
}

function saveBackup(context, current) {
  const id = `${Date.now()}-${crypto.randomUUID()}`;
  const record = { schemaVersion: 1, owner: 'aib', id, createdAt: new Date().toISOString(), host: context.host, target: context.target, scope: context.scope, block: current.kind === 'owned' ? current.block : null, blockHash: current.kind === 'owned' ? digest(current.block) : null, rulesetVersion: markerValue(current.block, context.markers.version), pluginVersion: current.record?.pluginVersion || null };
  const file = path.join(context.backupDir, `${id}.json`);
  privateJSON(file, record);
  return { id, file };
}

function persistChange(context, initial, nextBlock, source, status, extra = {}) {
  let changed = false, executed = false, backup;
  try {
    return withLock(context, () => {
      executed = true;
      const current = snapshot(context);
      if (current.fullHash !== initial.fullHash || current.exists !== initial.exists) fail('CONCURRENT_CHANGE');
      const next = replaceBlock(current, nextBlock);
      const contentChanged = current.text !== next;
      if (contentChanged) {
        backup = saveBackup(context, current);
        atomicWrite(context.target, next, { mode: current.mode, expected: current.fullHash });
        changed = true;
      }
      const written = readFile(context.target);
      const found = blockIn(written.text, context.markers);
      if ((nextBlock === null && found.kind !== 'missing') || (nextBlock !== null && found.block !== nextBlock)) fail('RULE_VERIFY_FAILED');
      const record = { schemaVersion: 1, owner: 'aib', target: context.target, host: context.host, scope: context.scope, rulesetVersion: source.version, pluginVersion: source.pluginVersion, blockHash: nextBlock ? ruleFingerprint(nextBlock) : null, migrationId: `rules-${crypto.randomUUID()}`, previousVersion: markerValue(current.block, context.markers.version), previousHash: current.block ? ruleFingerprint(current.block) : null, backupId: backup?.id || null, backupPath: backup?.file || null, status, recordedAt: new Date().toISOString(), ...extra };
      privateJSON(context.recordFile, record);
      return { ...record, changed, executed: true, reason: contentChanged ? 'Only the AIB managed block was replaced and verified.' : 'The managed block is unchanged; migration metadata was reconciled.' };
    });
  } catch (error) {
    return { status: 'upgrade_pending', changed, executed, target: context.target, host: context.host, scope: context.scope, backupId: backup?.id || null, backupPath: backup?.file || null, reason: error.code || 'RULE_WRITE_FAILED', error: true };
  }
}

export function migrateUserRules(context, { confirm = false, forceMigrate = false, automatic = false } = {}) {
  try {
    const { scoped, source, current, state } = baselineDetails(context);
    const plan = preview(scoped, current, source.block, source.version, source.hash);
    const automaticEligible = automatic && current.kind !== 'ambiguous' && (current.kind === 'owned' || current.kind === 'missing');
    if (state.status === 'ambiguous') return { status: 'blocked', error: true, changed: false, executed: false, reason: 'AMBIGUOUS_MANAGED_BLOCK', plan };
    if (state.status === 'current' && !state.upgradeEligible) return { status: 'current', changed: false, executed: false, reason: 'The actual managed block hash is current.', plan };
    if (automatic && !automaticEligible) return { status: 'blocked', error: true, changed: false, executed: false, reason: state.owned ? 'AUTOMATIC_RULE_SYNC_UNSAFE' : 'AUTOMATIC_RULE_SYNC_UNMANAGED', plan };
    if (forceMigrate && !confirm && !state.upgradeEligible && !automaticEligible) return { status: 'blocked', error: true, changed: false, executed: false, reason: state.owned ? 'NOT_A_VERSION_UPGRADE' : 'FIRST_INSTALL_REQUIRES_CONFIRMATION', plan };
    if (!confirm && !forceMigrate && !automatic) return { status: 'planned', changed: false, wouldChange: current.text !== replaceBlock(current, source.block), executed: false, reason: 'Read-only plan; use --confirm for initial installation or ordinary repair.', plan };
    return { ...persistChange(scoped, current, source.block, source, automatic && !confirm ? 'auto-migrated' : 'migrated', { forced: forceMigrate && !confirm, automatic }), plan };
  } catch (error) { return { status: 'blocked', error: true, changed: false, executed: false, reason: error.code || 'RULE_READ_FAILED' }; }
}

export function initProjectRules(context, { confirm = false } = {}) {
  try {
    const scoped = scopeContext(context, 'project'), source = sourceFor(scoped), current = snapshot(scoped);
    if (current.kind === 'ambiguous') fail('AMBIGUOUS_MANAGED_BLOCK');
    const plan = preview(scoped, current, source.block, source.version, source.hash);
    const wouldChange = current.text !== replaceBlock(current, source.block);
    if (!confirm) return { status: 'planned', changed: false, wouldChange, executed: false, reason: 'Project P1/P2 initialization requires --confirm.', plan };
    if (!wouldChange) return { status: 'current', changed: false, executed: false, reason: 'Project block is already current.', plan };
    return { ...persistChange(scoped, current, source.block, source, 'initialized'), plan };
  } catch (error) { return { status: 'blocked', error: true, changed: false, executed: false, reason: error.code || 'RULE_READ_FAILED' }; }
}

function readBackup(context, id) {
  if (!/^\d+-[a-f0-9-]+$/.test(id || '')) fail('INVALID_BACKUP_ID');
  const record = readJSON(path.join(context.backupDir, `${id}.json`));
  if (!record || record.id !== id || record.schemaVersion !== 1 || record.owner !== 'aib' || record.target !== context.target || record.host !== context.host || record.scope !== context.scope) fail('BACKUP_TARGET_MISMATCH');
  if (!Number.isFinite(Date.parse(record.createdAt))) fail('INVALID_BACKUP_DATE');
  if (record.block !== null && (typeof record.block !== 'string' || digest(record.block) !== record.blockHash || blockIn(record.block, context.markers).block !== record.block)) fail('INVALID_BACKUP_CONTENT');
  if (record.block === null && record.blockHash !== null) fail('INVALID_BACKUP_CONTENT');
  return record;
}

export function listRuleBackups(context, { scope = 'user' } = {}) {
  const scoped = scopeContext(context, scope);
  if (!fs.existsSync(scoped.backupDir)) return [];
  return fs.readdirSync(scoped.backupDir).filter((name) => name.endsWith('.json')).map((name) => readBackup(scoped, name.slice(0, -5))).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).map(({ id, createdAt, host, target, scope, rulesetVersion }) => ({ id, createdAt, host, target, scope, rulesetVersion }));
}

export function restoreManagedRules(context, { confirm = false, backupId, scope = 'user' } = {}) {
  try {
    const scoped = scopeContext(context, scope);
    const id = backupId || listRuleBackups(context, { scope })[0]?.id;
    if (!id) fail('NO_MATCHING_BACKUP');
    const backup = readBackup(scoped, id), current = snapshot(scoped);
    if (current.kind === 'ambiguous') fail('AMBIGUOUS_MANAGED_BLOCK');
    const plan = preview(scoped, current, backup.block, backup.rulesetVersion, backup.block ? ruleFingerprint(backup.block) : null);
    if (!confirm) return { status: 'planned', changed: false, executed: false, backupId: id, reason: 'Restoring this AIB block requires --confirm; unrelated user content is preserved.', plan };
    return { ...persistChange(scoped, current, backup.block, { version: backup.rulesetVersion, pluginVersion: backup.pluginVersion }, 'restored', { restoredFrom: id }), plan };
  } catch (error) { return { status: 'blocked', error: true, changed: false, executed: false, reason: error.code || 'RESTORE_FAILED' }; }
}
