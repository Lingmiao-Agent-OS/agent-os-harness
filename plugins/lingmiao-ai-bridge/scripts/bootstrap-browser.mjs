#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveRuleContext } from './lib/managed-rules.mjs';
import { inspectBrowser, executeBrowserInstall, writeBrowserRecord } from '../providers/browser/browser.mjs';

export async function main(argv = process.argv.slice(2), { env = process.env } = {}) {
  const json = argv.includes('--json');
  const confirm = argv.includes('--confirm');
  const pluginRoot = env.CLAUDE_PLUGIN_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const context = resolveRuleContext({ pluginRoot, root: env.AIB_PROJECT_ROOT || process.cwd(), host: env.AIB_HOST, env });
  const before = await inspectBrowser({ context, env, probe: false });
  let result = { status: before.ok ? 'PASS' : 'BLOCKED', changed: false, executed: false, inspection: before, reason: before.ok ? 'Playwright browser is already initialized.' : 'Browser bootstrap requires explicit confirmation. No download was attempted.' };
  if (confirm && !before.ok) {
    result = await executeBrowserInstall({ context, env, mode: env.AIB_BROWSER_MODE || 'managed' });
    result.recordPath = writeBrowserRecord({ context, env, result });
  }
  if (json) console.log(JSON.stringify(result, null, 2));
  else console.log(`${result.status} browser: ${result.reason}${result.inspection?.fix ? ` Fix: ${result.inspection.fix}` : ''}`);
  return result.status === 'PASS' ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
