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
      const core = path.join(root, 'node_modules', 'playwright-core');
      fs.mkdirSync(core, { recursive: true });
      fs.writeFileSync(path.join(core, 'package.json'), JSON.stringify({ name: 'playwright-core', version: '1.0.0' }));
      fs.writeFileSync(path.join(core, 'browsers.json'), JSON.stringify({ browsers: [{name:'chromium', revision:'1228', browserVersion:process.version.slice(1)}] }));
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

test('rejects old cache and reuses matching revision; explicit update is required otherwise', { skip: process.platform === 'win32' }, async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-chromium-version-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cli = path.join(root, 'playwright-cli');
  fs.writeFileSync(cli, '#!' + process.execPath + '\nconsole.log("0.1.25")\n', {mode:0o700});
  const core = path.join(root, 'node_modules', 'playwright-core');
  fs.mkdirSync(core, {recursive:true});
  fs.writeFileSync(path.join(core,'package.json'), JSON.stringify({name:'playwright-core',version:'1.0.0'}));
  fs.writeFileSync(path.join(core,'browsers.json'), JSON.stringify({browsers:[{name:'chromium',revision:'1228',browserVersion:'149.0.7827.55'}]}));
  const cache = path.join(root,'cache');
  const put = (revision, version) => {
    const file = path.join(cache,'chromium-'+revision,'chrome-linux64','chrome');
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file, '#!' + process.execPath + '\nconsole.log("Chromium '+version+'")\n', {mode:0o700});
    return file;
  };
  const old = put('1084','119.0.6045.9');
  const env = {...process.env,HOME:root,AIB_PROJECT_ROOT:root,AIB_PLATFORM:'linux',AIB_BROWSER_MODE:'managed', AIB_PLAYWRIGHT_CLI:cli, PLAYWRIGHT_BROWSERS_PATH:cache};
  delete env.AIB_PLAYWRIGHT_BROWSER_EXECUTABLE;
  delete env.AIB_CHROMIUM_MIN_VERSION;
  const first = await inspectBrowser({context:{root},env,probe:true});
  assert.equal(first.status,'BLOCKED');
  assert.equal(first.browserVersion,'119.0.6045.9');
  assert.equal(first.requiredBrowserVersion,'149.0.7827.55');
  assert.equal(first.updateRequired,true);
  const current = put('1228','149.0.7827.55');
  const second = await inspectBrowser({context:{root},env,probe:true});
  assert.equal(second.ok,true);
  assert.equal(second.browserPath,current);
  assert.equal(second.versionStatus,'MATCHED');
  assert.equal((await inspectBrowser({context:{root},env:{...env,AIB_PLAYWRIGHT_BROWSER_EXECUTABLE:old},probe:true})).ok,false);
  assert.equal((await inspectBrowser({context:{root},env:{...env,AIB_CHROMIUM_MIN_VERSION:'150'},probe:true})).updateRequired,true);
});
