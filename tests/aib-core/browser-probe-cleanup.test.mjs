import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inspectBrowser } from '../../plugins/lingmiao-ai-bridge/providers/browser/browser.mjs';

for (const failure of ['none', 'open', 'title', 'close', 'delete-data']) {
  test('managed browser probe validates page and cleanup: ' + failure,
    { skip: process.platform === 'win32' }, async (t) => {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-browser-test-'));
      t.after(() => fs.rmSync(root, { recursive: true, force: true }));
      const cli = path.join(root, 'playwright-cli');
      const log = path.join(root, 'calls.jsonl');
      const body = [
        '#!' + process.execPath,
        'const fs = require("node:fs");',
        'const args = process.argv.slice(2);',
        'if (args[0] === "--version") { console.log("0.1.25"); process.exit(0); }',
        'const command = args[1];',
        'fs.appendFileSync(process.env.FIXTURE_LOG, JSON.stringify({ command, session: args[0], browser: process.env.PLAYWRIGHT_MCP_BROWSER, cwd: process.cwd() }) + String.fromCharCode(10));',
        'if (command === process.env.FIXTURE_FAILURE) process.exit(7);',
        'if (command === "open") console.log("- Page Title: " + (process.env.FIXTURE_FAILURE === "title" ? "wrong" : "AIB browser check"));',
      ].join(String.fromCharCode(10));
      fs.writeFileSync(cli, body, { mode: 0o700 });
      const env = { ...process.env, HOME: root, AIB_PROJECT_ROOT: root, AIB_BROWSER_MODE: 'managed',
        AIB_PLAYWRIGHT_CLI: cli, AIB_PLAYWRIGHT_BROWSER_EXECUTABLE: process.execPath,
        PLAYWRIGHT_BROWSERS_PATH: path.join(root, 'cache'), PLAYWRIGHT_MCP_BROWSER: 'chrome',
        FIXTURE_LOG: log, FIXTURE_FAILURE: failure };
      const result = await inspectBrowser({ context: { root }, env, probe: true, launch: true });
      const calls = fs.readFileSync(log, 'utf8').trim().split(String.fromCharCode(10)).map(JSON.parse);
      assert.equal(result.status, failure === 'none' ? 'PASS' : 'FAIL');
      assert.equal(result.launchProbe, failure === 'none' ? 'PASS' : 'FAIL');
      assert.deepEqual(calls.map(x => x.command), ['open', 'close', 'delete-data']);
      assert.equal(new Set(calls.map(x => x.session)).size, 1);
      assert.ok(calls.every(x => x.browser === 'chromium'));
      assert.ok(calls.every(x => !fs.existsSync(x.cwd)));
      assert.equal(env.PLAYWRIGHT_MCP_BROWSER, 'chrome');
    });
}
