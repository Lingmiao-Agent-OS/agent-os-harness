// Explicit, read-only runtime probe followed by publication of non-secret metadata.
// No browser download, launch, automation Profile, CDP endpoint or cookies.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { inspectBrowser } from '../providers/browser/browser.mjs';
import { interactiveBrowserRecord } from './lib/interactive-browser-runtime.mjs';

const result = await inspectBrowser({ env: { ...process.env, AIB_BROWSER_MODE: 'managed' }, probe: true, launch: false });
if (!result.ok || !result.browserPath || !result.browserVersion) {
  throw new Error(result.reason || 'Harness Chromium runtime unavailable');
}
if (process.platform !== 'darwin') throw new Error('Interactive App P0 is macOS only');
const executable = fs.realpathSync(result.browserPath);
const lipo = spawnSync('/usr/bin/lipo', ['-archs', executable], { encoding: 'utf8', timeout: 5000 });
if (lipo.status !== 0) throw new Error('Unable to inspect Chromium architecture');
const record = interactiveBrowserRecord({ executable, browserVersion: result.browserVersion,
  platform: process.platform, architecture: process.arch, binaryArchitectures: lipo.stdout.trim().split(/\s+/) });
const directory = path.join(os.homedir(), '.lingmiao');
fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
const target = path.join(directory, 'browser-runtime-v1.json');
const temp = path.join(directory, '.browser-runtime-' + process.pid + '-' + Date.now());
try { fs.writeFileSync(temp, JSON.stringify(record, null, 2) + '\n', { mode: 0o600, flag: 'wx' }); fs.renameSync(temp, target); }
finally { if (fs.existsSync(temp)) fs.unlinkSync(temp); }
console.log(JSON.stringify(record));
