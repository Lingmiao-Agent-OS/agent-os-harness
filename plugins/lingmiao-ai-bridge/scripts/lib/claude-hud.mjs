import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { hudPayload, pluginsRoot, userInstalls } from '../../components/claude-hud/statusline.mjs';

const component = 'claude-hud';
const cli = '--host=claude --component=claude-hud';
const minNode = '22.18.0';
const supportsNode = (version) => {
  const [major, minor] = version.split('.').map(Number);
  return major > 22 || (major === 22 && minor >= 18);
};
const json = (value) => JSON.stringify(value, null, 2) + '\n';
const safeStat = (file) => fs.lstatSync(file, { throwIfNoEntry: false });
const realpath = (file) => { try { return fs.realpathSync(file); } catch { return null; } };

function readLocal(file) {
  const stat = safeStat(file);
  if (!stat) return { text: null, mode: 0o600 };
  if (!stat.isFile()) throw new Error('HUD_UNSAFE_TARGET');
  return { text: fs.readFileSync(file, 'utf8'), mode: stat.mode & 0o777 };
}

function readSettings(file) {
  const current = readLocal(file);
  const value = current.text === null ? {} : JSON.parse(current.text.replace(/^﻿/, ''));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('HUD_INVALID_SETTINGS');
  return { ...current, value };
}

function quote(value, shell) {
  return `'${value.replaceAll("'", shell === 'powershell' ? "''" : "'\\''")}'`;
}

function tail(launcher, id, shell) {
  const value = shell === 'posix' ? launcher : launcher.replaceAll('\\', '/');
  return ` ${quote(value, shell)} ${quote(id, shell)}`;
}

function commandFor(node, launcher, id, shell) {
  const value = shell === 'posix' ? node : node.replaceAll('\\', '/');
  return `${shell === 'powershell' ? '& ' : ''}${quote(value, shell)}${tail(launcher, id, shell)}`;
}

const shells = process.platform === 'win32' ? ['gitbash', 'powershell'] : ['posix'];

function configuredNode(command, launcher, id) {
  for (const shell of shells) {
    const suffix = tail(launcher, id, shell);
    const prefix = shell === 'powershell' ? '& ' : '';
    if (!command?.startsWith(prefix + "'") || !command.endsWith(suffix)) continue;
    const node = command.slice(prefix.length + 1, command.length - suffix.length - 1).replaceAll(shell === 'powershell' ? "''" : "'\\''", "'");
    if (path.isAbsolute(node) && command === commandFor(node, launcher, id, shell)) return node;
  }
  return null;
}

function isLegacyCommand(command, cacheRoot, id) {
  // 2.x 的自动装配只生成这一种命令。只迁移同一个市场的旧缓存路径，不替换其他自定义命令。
  const file = /^node "([^"\r\n]+)"$/.exec(command ?? '')?.[1];
  if (!file || !path.isAbsolute(file)) return false;
  const cache = path.join(cacheRoot, 'cache', id.split('@')[1], 'aib');
  const [version, bin, name, extra] = path.relative(cache, file).split(path.sep);
  return /^2\.\d+\.\d+$/.test(version) && bin === 'bin' && name === 'aib-statusline.mjs' && extra === undefined;
}

function presetPlan(hostRoot, source) {
  const plugins = path.join(hostRoot, 'plugins');
  const directory = path.join(plugins, 'claude-hud');
  const file = path.join(directory, 'config.json');
  // 允许用户共享 HUD 偏好，但 Doctor 不往符号链接所指的共享目录写入预设。
  const seed = [plugins, directory].every((dir) => !safeStat(dir) || safeStat(dir).isDirectory()) && !safeStat(file);
  return seed ? { directory, file, source } : null;
}

function snapshot(context, env) {
  const base = { component, bundled: true, liveStatusLine: 'NOT_RUN', ok: false };
  if (context.host !== 'claude') return { inspection: { ...base, status: 'SKIPPED', reason: '内置 HUD 仅用于交互式 Claude Code CLI。' } };
  const payload = hudPayload(context.pluginRoot);
  const bundle = path.dirname(payload);
  const file = path.join(context.hostRoot, 'settings.json');
  const directory = path.join(context.hostRoot, 'aib');
  const launcher = path.join(directory, 'claude-hud-statusline.mjs');
  const launcherSrc = path.join(bundle, 'statusline.mjs');
  const presetSrc = path.join(bundle, 'aib-default-config.json');
  let version;
  try {
    version = JSON.parse(fs.readFileSync(path.join(payload, 'package.json'), 'utf8')).version;
    if (!/^\d+\.\d+\.\d+$/.test(version) || !['hud.mjs', 'src/main.ts', 'fence.mjs', 'collector.mjs', 'LICENSE'].every((name) => fs.existsSync(path.join(payload, name))) || !fs.existsSync(presetSrc)) throw new Error();
  } catch { return { inspection: { ...base, bundled: false, status: 'FAIL', reason: '安装包中的 Claude HUD 运行文件不完整。请通过宿主重装 AIB。' } }; }
  const known = { ...base, version, minimumNode: minNode, node: process.versions.node };
  const stop = (reason, detail) => ({ inspection: { ...known, status: 'BLOCKED', reason, detail } });

  try {
    const active = realpath(context.pluginRoot);
    const installed = userInstalls(context.hostRoot, env).filter((entry) => realpath(entry.installPath) === active);
    if (installed.length !== 1) return stop('HUD_USER_INSTALL_REQUIRED', '请从已安装并启用的用户级 AIB 插件执行 Doctor；用户级 statusLine 不会绑定到项目或开发目录。');
    const [{ id }] = installed;
    const current = readSettings(file);
    if (current.value.enabledPlugins?.[id] === false) return stop('HUD_AIB_DISABLED', '此 Claude Code 用户配置已禁用 AIB。');
    const dirStat = safeStat(directory);
    if (dirStat && !dirStat.isDirectory()) return stop('HUD_UNSAFE_LAUNCHER_DIRECTORY', '保留已有的 aib 目录链接或文件。');
    const saved = readLocal(launcher);
    const launcherText = fs.readFileSync(launcherSrc, 'utf8');
    if (saved.text !== null && saved.text !== launcherText) return stop('HUD_UNMANAGED_LAUNCHER', '保留已有的同名启动器。');
    const line = current.value.statusLine;
    const erased = !Object.hasOwn(current.value, 'statusLine');
    const previousCommand = line?.type === 'command' && typeof line.command === 'string' ? line.command : null;
    const pinnedNode = configuredNode(previousCommand, launcher, id);
    const legacy = isLegacyCommand(previousCommand, pluginsRoot(context.hostRoot, env), id);
    if (!erased && !pinnedNode && !legacy) return stop('HUD_EXISTING_STATUSLINE', '保留用户或第三方的 statusLine，不会自动替换。');
    if (pinnedNode && saved.text !== null && fs.existsSync(pinnedNode)) {
      return { inspection: { ...known, status: 'READY', ok: true, reason: '内置 HUD 已绑定；本检查不代表真实终端已渲染。' } };
    }
    if (!supportsNode(process.versions.node) || process.versions.bun) return stop('HUD_NODE_TOO_OLD', `请在 Node.js ${minNode}+ 下重新运行 Doctor。不会修改 Node 默认版本或自动安装。`);
    const shell = process.platform !== 'win32' ? 'posix' : env.MSYSTEM || /bash/i.test(env.SHELL ?? '') ? 'gitbash' : 'powershell';
    const preset = presetPlan(context.hostRoot, presetSrc);
    const command = commandFor(process.execPath, launcher, id, shell);
    const operation = erased ? 'install' : 'repair';
    const plan = {
      scope: '$CLAUDE_CONFIG_DIR/settings.json 的用户级 statusLine（默认 ~/.claude/settings.json）',
      diff: { statusLine: erased ? '新增 AIB 状态栏命令' : '替换已识别的 AIB 状态栏命令（原值只写入私有备份）', launcher: '使用 aib/claude-hud-statusline.mjs', preset: preset ? '缺少 HUD 偏好时写入备份分支的中文紧凑预设' : '不写入 HUD 偏好' },
      preserve: '其他 settings 字段、第三方 statusLine、已有 HUD 偏好、权限和 Hook 均保留。',
      command: `node "<plugin-root>/scripts/doctor.mjs" ${cli} --${operation} --confirm --json`,
      restart: '重新打开一次交互式 Claude Code；当前项目或组织有更高优先级设置时，以宿主实际生效值为准。',
      rollback: '只移除本次新增的 statusLine 字段，或者从 Doctor 生成的私有备份取回原 statusLine 字段。不要覆盖整份 settings.json。',
    };
    const reason = legacy ? 'HUD_LEGACY_BINDING' : 'HUD_SETUP_REQUIRED';
    return { inspection: { ...known, status: 'SETUP_REQUIRED', reason, plan }, current, file, launcher, launcherText, saved, preset, command };
  } catch {
    return stop('HUD_UNSAFE_SETTINGS', '无法安全读取设置、启动器或预设；保留原文件，不写入。');
  }
}

export function inspectClaudeHud(context, env = process.env) {
  return snapshot(context, env).inspection;
}

function updateSettings(file, current, statusLine) {
  const temp = `${file}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(temp, json({ ...current.value, statusLine }), { flag: 'wx', mode: current.mode });
  try {
    const latest = readSettings(file);
    if (latest.text !== current.text || latest.mode !== current.mode) throw new Error('HUD_CONCURRENT_SETTINGS_CHANGE');
    if (process.platform !== 'win32') fs.chmodSync(temp, current.mode);
    fs.renameSync(temp, file);
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
}

export function manageClaudeHud({ context, operation, confirm, env }) {
  const before = snapshot(context, env);
  const { inspection } = before;
  const base = { component, operation, changed: false, executed: false, inspection, reason: inspection.reason };
  if (operation === 'check' || inspection.status === 'SKIPPED') return { ...base, status: inspection.status, error: ['BLOCKED', 'FAIL'].includes(inspection.status) };
  if (operation === 'upgrade') return { ...base, status: 'NOT_RUN', reason: 'HUD 随 AIB 插件升级，通过宿主更新 AIB；Doctor 不单独下载 HUD。' };
  if (!['install', 'repair'].includes(operation)) return { ...base, status: 'not_implemented', reason: '如需停用，请仅移除或恢复用户配置中的 statusLine。' };
  if (inspection.status !== 'SETUP_REQUIRED') return { ...base, status: inspection.status, error: !inspection.ok };
  const { current, file, launcher, launcherText, saved, preset, command } = before;
  const { plan } = inspection;
  if (!confirm) return { ...base, status: 'planned', plan };
  let changed = false, executed = false, backupPath;
  let lock, fd;
  try {
    const directory = path.dirname(launcher);
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
    if (!safeStat(directory)?.isDirectory()) throw new Error('HUD_UNSAFE_LAUNCHER_DIRECTORY');
    lock = path.join(directory, 'claude-hud.lock');
    fd = fs.openSync(lock, 'wx', 0o600);
    executed = true;
    if (readSettings(file).text !== current.text || readLocal(launcher).text !== saved.text) throw new Error('HUD_CONCURRENT_SETTINGS_CHANGE');
    if (saved.text === null) {
      fs.writeFileSync(launcher, launcherText, { flag: 'wx', mode: 0o600 });
      changed = true;
    }
    if (preset && presetPlan(context.hostRoot, preset.source)) {
      fs.mkdirSync(preset.directory, { recursive: true, mode: 0o700 });
      try {
        fs.writeFileSync(preset.file, fs.readFileSync(preset.source), { flag: 'wx', mode: 0o600 });
        changed = true;
      } catch (error) { if (error.code !== 'EEXIST') throw error; }
    }
    if (current.value.statusLine) {
      const backup = path.join(directory, `claude-hud-${crypto.randomUUID()}.backup.json`);
      fs.writeFileSync(backup, json({ statusLine: current.value.statusLine }), { flag: 'wx', mode: 0o600 });
      backupPath = backup;
      changed = true;
    }
    updateSettings(file, current, { ...current.value.statusLine, type: 'command', command });
    changed = true;
    const after = inspectClaudeHud(context, env);
    return { ...base, plan, executed, changed, backupPath, status: after.ok ? 'PASS' : 'FAIL', error: !after.ok, inspection: after, reason: after.reason };
  } catch (error) {
    return { ...base, plan, executed, changed, backupPath, status: 'FAIL', error: true, reason: error.code === 'EEXIST' && fd === undefined ? 'HUD_SETUP_LOCKED' : /^HUD_[A-Z_]+$/.test(error.message) ? error.message : 'HUD_SETUP_FAILED' };
  } finally {
    if (fd !== undefined) {
      fs.closeSync(fd);
      try { fs.unlinkSync(lock); } catch { /* 不掩盖设置操作的实际结果。 */ }
    }
  }
}
