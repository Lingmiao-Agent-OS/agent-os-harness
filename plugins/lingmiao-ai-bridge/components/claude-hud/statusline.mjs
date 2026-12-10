import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const self = fileURLToPath(import.meta.url);
const pluginId = /^aib@[a-z0-9][a-z0-9_.-]*$/i;

function configPath(value) {
  return path.resolve(value === '~' || value.startsWith('~/') ? path.join(os.homedir(), value.slice(1)) : value);
}

export function pluginsRoot(hostRoot, env) {
  return env.CLAUDE_CODE_PLUGIN_CACHE_DIR?.trim() ? configPath(env.CLAUDE_CODE_PLUGIN_CACHE_DIR.trim()) : path.join(hostRoot, 'plugins');
}

export function userInstalls(hostRoot, env) {
  try {
    const records = JSON.parse(fs.readFileSync(path.join(pluginsRoot(hostRoot, env), 'installed_plugins.json'), 'utf8')).plugins;
    return Object.entries(records).flatMap(([id, entries]) => {
      if (!pluginId.test(id) || !Array.isArray(entries)) return [];
      const users = entries.filter((entry) => entry?.scope === 'user');
      const installPath = users[0]?.installPath;
      return users.length === 1 && typeof installPath === 'string' && path.isAbsolute(installPath) ? [{ id, installPath }] : [];
    });
  } catch { return []; }
}

export function hudPayload(pluginRoot) {
  return path.join(pluginRoot, 'components', 'claude-hud', 'upstream');
}

async function render(id) {
  // 这个文件由 Doctor 复制到 Claude 配置目录的 aib/ 下。只信任宿主登记的用户级安装，不扫描缓存或当前项目。
  const hostRoot = path.dirname(path.dirname(self));
  const env = { ...process.env, CLAUDE_HUD_ALLOW_EXTRA_CMD: '0' };
  const disabled = env.CLAUDE_HUD_DISABLE?.trim().toLowerCase();
  if (disabled && !['0', 'false', 'off', 'no'].includes(disabled)) return;
  if (env.CLAUDE_CONFIG_DIR || hostRoot !== path.join(os.homedir(), '.claude')) env.CLAUDE_CONFIG_DIR = hostRoot;
  try {
    const settings = JSON.parse(fs.readFileSync(path.join(hostRoot, 'settings.json'), 'utf8').replace(/^﻿/, ''));
    if (settings.enabledPlugins?.[id] === false) return;
    const current = userInstalls(hostRoot, env).find((entry) => entry.id === id);
    if (!current) throw new Error('AIB_NOT_INSTALLED');
    const file = path.join(hudPayload(current.installPath), 'hud.mjs');
    const columns = Number.parseInt(env.COLUMNS ?? '', 10);
    if (columns > 0) env.COLUMNS = String(Math.max(1, columns - 4));
    const hud = await import(pathToFileURL(file).href);
    // 只允许渲染，不把命令行参数传给上游的安装/写配置入口。
    await hud.main({ argv: [process.execPath, file], env });
  } catch {
    process.stdout.write('AIB HUD 不可用，请运行 /aib:doctor。\n');
  }
}

let entry;
try { if (process.argv[1]) entry = fs.realpathSync(process.argv[1]); } catch { /* 被导入时不运行。 */ }
if (entry === self) await render(process.argv[2]);
