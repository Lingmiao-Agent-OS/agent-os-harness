#!/usr/bin/env node
/** Resolve the installed entry first, then run it in an explicit startup project. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pluginRoot = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'));
const entries = new Set(['mcp/context-mode/start.mjs', 'hooks/cmm/launch.mjs']);

export function startupProject({ env = process.env, installedRoot = pluginRoot } = {}) {
  const selected = env.AIB_PROJECT_ROOT || env.PWD;
  const label = env.AIB_PROJECT_ROOT ? 'AIB_PROJECT_ROOT' : 'PWD';
  const hint = 'Start Codex from the project with AIB_PROJECT_ROOT set to its absolute directory.';
  if (!selected || !path.isAbsolute(selected)) throw new Error(`AIB_CODEX_PROJECT_ROOT_REQUIRED: ${hint}`);
  let project;
  try {
    if (!fs.statSync(selected).isDirectory()) throw new Error('not a directory');
    project = fs.realpathSync(selected);
  } catch { throw new Error(`AIB_CODEX_PROJECT_ROOT_INVALID: ${label} is not an existing directory. ${hint}`); }
  const installed = fs.realpathSync(installedRoot);
  if (project === installed || project.startsWith(installed + path.sep)) {
    throw new Error(`AIB_CODEX_PROJECT_ROOT_INVALID: ${label} points inside the installed plugin. ${hint}`);
  }
  return project;
}

async function main() {
  const [entry, ...extra] = process.argv.slice(2);
  if (!entries.has(entry) || extra.length) throw new Error('AIB_CODEX_MCP_ENTRY_INVALID: select a packaged resident provider.');
  const absoluteEntry = path.join(pluginRoot, entry);
  if (!fs.statSync(absoluteEntry).isFile()) throw new Error('AIB_CODEX_MCP_ENTRY_MISSING: reinstall the plugin package.');
  const project = startupProject();
  process.env.AIB_PROJECT_ROOT = project;
  process.chdir(project);
  await import(pathToFileURL(absoluteEntry).href);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await main(); }
  catch (error) { process.stderr.write(`[aib-codex-mcp] ${error.message}\n`); process.exitCode = 1; }
}
