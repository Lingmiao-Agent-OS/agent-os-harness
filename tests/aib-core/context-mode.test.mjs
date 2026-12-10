import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { inspectRuntime, supportsNode } from "../../plugins/lingmiao-ai-bridge/mcp/context-mode/scripts/runtime.mjs";
import { createInstallLockMetadata, installLockPath, writeInstallLock } from "../../plugins/lingmiao-ai-bridge/mcp/context-mode/scripts/install-lock.mjs";

const provider = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../plugins/lingmiao-ai-bridge/mcp/context-mode");
const pkg = JSON.parse(fs.readFileSync(path.join(provider, "package.json"), "utf8"));

function copyPackage(t, dependencies = false) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aib context-mode "));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const install = path.join(root, "plugin with spaces");
  for (const file of ["package.json", ...pkg.files]) {
    const target = path.join(install, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(provider, file), target);
  }
  if (dependencies) fs.cpSync(path.join(provider, "node_modules"), path.join(install, "node_modules"), { recursive: true });
  const home = path.join(root, "home");
  const project = path.join(root, "project with spaces");
  const config = path.join(home, "custom claude");
  const tmp = path.join(root, "tmp");
  for (const dir of [home, project, config, tmp]) fs.mkdirSync(dir, { recursive: true });
  const env = {
    ...process.env, HOME: home, USERPROFILE: home,
    CLAUDE_CONFIG_DIR: config, CODEX_HOME: path.join(home, ".codex"),
    AIB_PROJECT_ROOT: project, AIB_CONTEXT_MODE_DATA_DIR: path.join(root, "provider data"),
    TMPDIR: tmp, TMP: tmp, TEMP: tmp,
  };
  return { root, install, home, project, config, tmp, env };
}

test("embedded package declarations are complete and direct dependencies are pinned", () => {
  assert.equal(pkg.private, true);
  assert.equal(pkg.engines.node, ">=22.5.0");
  assert.equal(pkg.scripts.postinstall, undefined);
  assert.equal(pkg.bin, undefined);
  for (const file of pkg.files) assert.ok(fs.statSync(path.join(provider, file)).isFile(), file);
  for (const file of Object.values(pkg.exports)) assert.ok(fs.existsSync(path.join(provider, file)), file);
  for (const version of Object.values(pkg.dependencies)) assert.match(version, /^\d+\.\d+\.\d+$/);
  const lock = JSON.parse(fs.readFileSync(path.join(provider, "package-lock.json"), "utf8"));
  assert.deepEqual(lock.packages[""].dependencies, pkg.dependencies);
  for (const [name, entry] of Object.entries(lock.packages)) {
    if (name === "") continue;
    assert.match(entry.integrity, /^sha512-/);
    assert.match(entry.resolved, /^https:\/\/registry\.npmjs\.org\//);
  }
});

test("missing dependencies fail before runtime evaluation and setup stays read-only without confirmation", (t) => {
  const f = copyPackage(t);
  const settings = path.join(f.config, "settings.json");
  const original = '{"enabledPlugins":{"context-mode@context-mode":false},"custom":"keep"}\n';
  fs.writeFileSync(settings, original);
  const startup = spawnSync(process.execPath, [path.join(f.install, "start.mjs")], { cwd: f.project, env: f.env, encoding: "utf8", timeout: 10000 });
  assert.equal(startup.status, 1);
  assert.equal(startup.stdout, "");
  const failure = JSON.parse(startup.stderr);
  assert.equal(failure.code, "AIB_CONTEXT_MODE_NOT_READY");
  assert.ok(failure.checks.some((item) => item.id.startsWith("dependency:") && item.status === "FAIL"));
  const dry = spawnSync(process.execPath, [path.join(f.install, "scripts/setup.mjs"), "--json"], { cwd: f.project, env: f.env, encoding: "utf8", timeout: 10000 });
  const plan = JSON.parse(dry.stdout);
  // Node 20 core CI is intentionally outside this provider's support range.
  assert.equal(plan.status, supportsNode() ? "planned" : "failed");
  assert.equal(plan.changed, false);
  assert.equal(fs.readFileSync(settings, "utf8"), original);
  assert.equal(fs.existsSync(path.join(f.install, "node_modules")), false);
  assert.equal(fs.existsSync(path.join(f.config, "hooks")), false);
  assert.equal(fs.existsSync(f.env.AIB_CONTEXT_MODE_DATA_DIR), false);
  assert.equal(fs.readdirSync(f.install).some((name) => name.startsWith(".aib-context-mode-install")), false);
});

test("changed vendor bytes are diagnosed before any provider code is loaded", (t) => {
  const f = copyPackage(t);
  fs.appendFileSync(path.join(f.install, "server.bundle.mjs"), "\nthrow new Error('must not execute');\n");
  const report = inspectRuntime({ root: f.install });
  assert.equal(report.ok, false);
  assert.equal(report.native, "NOT_RUN");
  assert.equal(report.checks.find((item) => item.id === "integrity:server.bundle.mjs").status, "FAIL");
  assert.equal(fs.existsSync(f.env.AIB_CONTEXT_MODE_DATA_DIR), false);
});

test("failed confirmed installation preserves prior dependencies and releases its own lock", { skip: !supportsNode() }, (t) => {
  const f = copyPackage(t);
  const prior = path.join(f.install, "node_modules", "keep-existing.txt");
  fs.mkdirSync(path.dirname(prior), { recursive: true });
  fs.writeFileSync(prior, "previous installation");
  const failed = spawnSync(process.execPath, [path.join(f.install, "scripts/setup.mjs"), "--confirm", "--json"], {
    cwd: f.project, encoding: "utf8", timeout: 15000,
    env: { ...f.env, npm_config_offline: "true", npm_config_cache: path.join(f.root, "empty npm cache"), npm_config_logs_max: "0" },
  });
  assert.equal(failed.status, 1, failed.stderr);
  const report = JSON.parse(failed.stdout);
  assert.equal(report.status, "failed");
  assert.equal(report.changed, false);
  assert.equal(fs.readFileSync(prior, "utf8"), "previous installation");
  assert.equal(fs.readdirSync(f.install).some((name) => name.startsWith(".aib-context-mode-install")), false);
});

test("a concurrent install is rejected without deleting another installer's lock", { skip: !supportsNode() }, (t) => {
  const f = copyPackage(t);
  const lock = path.join(f.install, ".aib-context-mode-install.lock");
  fs.writeFileSync(lock, "another installer");
  const rejected = spawnSync(process.execPath, [path.join(f.install, "scripts/setup.mjs"), "--confirm", "--json"], { cwd: f.project, env: f.env, encoding: "utf8", timeout: 10000 });
  assert.equal(rejected.status, 1);
  assert.equal(JSON.parse(rejected.stdout).changed, false);
  assert.equal(fs.readFileSync(lock, "utf8"), "another installer");
});

function fakeNpm(t, f, marker) {
  const script = path.join(f.root, "npm-cli.js");
  const dependencies = JSON.stringify(pkg.dependencies);
  fs.writeFileSync(script, `
    const fs = require("node:fs");
    const path = require("node:path");
    const marker = ${JSON.stringify(marker)};
    const dependencies = ${dependencies};
    if (process.env.AIB_TEST_NPM_MODE === "timeout" && !fs.existsSync(marker)) {
      fs.writeFileSync(marker, "started");
      setTimeout(() => {}, 60_000);
    } else {
      for (const [name, version] of Object.entries(dependencies)) {
        const directory = path.join(process.cwd(), "node_modules", name);
        fs.mkdirSync(directory, { recursive: true });
        fs.writeFileSync(path.join(directory, "package.json"), JSON.stringify({ name, version }));
        if (name === "better-sqlite3") fs.writeFileSync(path.join(directory, "index.js"), "module.exports = class Database { exec() {} prepare() { return { get() { return { n: 1 }; } }; } close() {} };");
      }
    }
  `, { mode: 0o755 });
  t.after(() => fs.rmSync(script, { force: true }));
  return script;
}

test("a timed-out dependency install releases its lock and the next Doctor repair succeeds", { skip: !supportsNode() }, (t) => {
  const f = copyPackage(t);
  const npm = fakeNpm(t, f, path.join(f.root, "first-install.marker"));
  const env = {
    ...f.env,
    npm_execpath: npm,
    AIB_TEST_NPM_MODE: "timeout",
    AIB_CONTEXT_MODE_NPM_TIMEOUT_MS: "100",
    AIB_CONTEXT_MODE_TERMINATION_GRACE_MS: "100",
    AIB_CONTEXT_MODE_CLEANUP_GRACE_MS: "500",
    AIB_CONTEXT_MODE_SETUP_TIMEOUT_MS: "1",
  };
  const entry = path.join(f.install, "scripts/setup.mjs");
  const first = spawnSync(process.execPath, [entry, "--confirm", "--json"], { cwd: f.project, env, encoding: "utf8", timeout: 5000 });
  assert.equal(first.status, 1, first.stderr);
  const failure = JSON.parse(first.stdout);
  assert.equal(failure.status, "failed");
  assert.equal(failure.failure.stage, "npm-install");
  assert.equal(failure.failure.code, "INSTALL_TIMEOUT");
  assert.equal(failure.failure.timedOut, true);
  assert.equal(failure.lock.status, "released");
  assert.equal(fs.existsSync(installLockPath(f.install)), false);
  assert.equal(fs.readdirSync(f.install).some((name) => name.startsWith(".aib-context-mode-install-")), false);

  const second = spawnSync(process.execPath, [entry, "--confirm", "--json"], {
    cwd: f.project, env: { ...env, AIB_TEST_NPM_MODE: "success" }, encoding: "utf8", timeout: 5000,
  });
  assert.equal(second.status, 0, second.stderr);
  const success = JSON.parse(second.stdout);
  assert.equal(success.status, "installed");
  assert.equal(success.report.ok, true);
  assert.equal(success.report.native, "PASS");
  assert.equal(success.lock.status, "released");
});

test("an active owned lock blocks repair without taking or changing the parallel install", { skip: !supportsNode() }, (t) => {
  const f = copyPackage(t);
  const lockPath = installLockPath(f.install);
  const metadata = createInstallLockMetadata(f.install);
  const fd = fs.openSync(lockPath, "wx", 0o600);
  writeInstallLock(fd, metadata);
  fs.closeSync(fd);
  const before = fs.readFileSync(lockPath, "utf8");
  const result = spawnSync(process.execPath, [path.join(f.install, "scripts/setup.mjs"), "--confirm", "--json"], { cwd: f.project, env: f.env, encoding: "utf8", timeout: 5000 });
  assert.equal(result.status, 1, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.status, "blocked");
  assert.equal(report.lock.status, "active");
  assert.equal(report.lock.reason, "LOCK_ACTIVE");
  assert.equal(fs.readFileSync(lockPath, "utf8"), before);
});

function mcpClient(f) {
  const child = spawn(process.execPath, [path.join(f.install, "start.mjs")], { cwd: f.project, env: f.env, stdio: ["pipe", "pipe", "pipe"] });
  let buffer = "", stderr = "", nextId = 1;
  const pending = new Map();
  const exited = once(child, "exit");
  child.stderr.on("data", (chunk) => { stderr += chunk; });
  child.stdout.on("data", (chunk) => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, end); buffer = buffer.slice(end + 1);
      if (!line.trim()) continue;
      let message;
      try { message = JSON.parse(line); }
      catch (error) { for (const item of pending.values()) item.reject(error); continue; }
      const item = pending.get(message.id);
      if (item) { clearTimeout(item.timer); pending.delete(message.id); message.error ? item.reject(new Error(JSON.stringify(message.error))) : item.resolve(message.result); }
    }
  });
  child.once("exit", (code, signal) => {
    for (const item of pending.values()) { clearTimeout(item.timer); item.reject(new Error(`MCP exited ${code}/${signal}: ${stderr}`)); }
    pending.clear();
  });
  const request = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    const timer = setTimeout(() => { pending.delete(id); child.kill(); reject(new Error(`${method} timed out: ${stderr}`)); }, 15000);
    pending.set(id, { resolve, reject, timer });
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
  });
  return {
    child, request,
    async initialize() {
      const result = await request("initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "aib-context-mode-acceptance", version: "1" } });
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);
      return result;
    },
    async close() {
      child.stdin.end();
      const timer = setTimeout(() => child.kill("SIGKILL"), 5000);
      const [code, signal] = await exited;
      clearTimeout(timer);
      assert.equal(signal, null, `MCP required forced shutdown: ${stderr}`);
      assert.equal(code, 0, stderr);
    },
  };
}

test("real embedded MCP survives a copied install, persists FTS5 data and preserves standalone settings", {
  skip: process.env.AIB_CONTEXT_MODE_INTEGRATION !== "1" ? "Set AIB_CONTEXT_MODE_INTEGRATION=1 after installing the pinned provider dependencies" : false,
  timeout: 60000,
}, async (t) => {
  assert.ok(supportsNode(), "Provider integration requires Node >=22.5.0");
  const readiness = inspectRuntime({ probeNative: true });
  assert.equal(readiness.ok, true, JSON.stringify(readiness));
  assert.equal(readiness.native, "PASS");
  const f = copyPackage(t, true);
  const standalone = path.join(f.config, "plugins/cache/context-mode/context-mode/0.0.0");
  const legacy = path.join(f.home, ".context-mode/content/standalone.db");
  const settings = path.join(f.config, "settings.json");
  const registry = path.join(f.config, "plugins/installed_plugins.json");
  fs.mkdirSync(path.dirname(registry), { recursive: true });
  fs.mkdirSync(path.dirname(legacy), { recursive: true });
  fs.writeFileSync(settings, '{"enabledPlugins":{"context-mode@context-mode":false,"other@plugin":true},"hooks":{"SessionStart":[{"hooks":[{"type":"command","command":"keep-third-party-hook"}]}]}}\n');
  fs.writeFileSync(registry, JSON.stringify({ plugins: { "context-mode@context-mode": [{ version: "0.0.0", installPath: standalone }] } }));
  fs.writeFileSync(legacy, "standalone provider data must remain unchanged");
  fs.utimesSync(legacy, 0, 0);
  const staleDb = path.join(f.tmp, "context-mode-2147483647.db");
  fs.writeFileSync(staleDb, "unrelated temporary provider data");
  const before = new Map([settings, registry, legacy, staleDb].map((file) => [file, fs.readFileSync(file)]));

  // Audit unexpected startup HTTP. Index/search are deliberately local operations.
  const networkLog = path.join(f.root, "unexpected-network.log");
  const preload = path.join(f.root, "network-audit.mjs");
  fs.writeFileSync(preload, `import https from 'node:https'; import http from 'node:http'; import fs from 'node:fs'; import {syncBuiltinESMExports} from 'node:module';\nconst reject=()=>{fs.appendFileSync(${JSON.stringify(networkLog)},'network request\\n');throw new Error('Unexpected network request');};https.request=reject;https.get=reject;http.request=reject;http.get=reject;globalThis.fetch=reject;syncBuiltinESMExports();\n`);
  f.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS || ""} --import=${JSON.stringify(preload)}`.trim();

  let client = mcpClient(f);
  t.after(() => { if (client.child.exitCode === null) client.child.kill("SIGKILL"); });
  const initialize = await client.initialize();
  assert.equal(initialize.serverInfo.name, "context-mode");
  const { tools } = await client.request("tools/list");
  for (const name of ["ctx_execute", "ctx_execute_file", "ctx_index", "ctx_search", "ctx_fetch_and_index", "ctx_batch_execute", "ctx_doctor"]) assert.ok(tools.some((tool) => tool.name === name), name);
  assert.equal(tools.some((tool) => tool.name === "ctx_upgrade"), false);
  const index = await client.request("tools/call", { name: "ctx_index", arguments: { content: "# Runtime acceptance\n\nquartzamberzeta is the persisted AIB SQLite FTS5 sentinel.", source: "aib-runtime-acceptance" } });
  assert.notEqual(index.isError, true, JSON.stringify(index));
  const search = await client.request("tools/call", { name: "ctx_search", arguments: { queries: ["quartzamberzeta"], source: "aib-runtime-acceptance" } });
  assert.notEqual(search.isError, true, JSON.stringify(search));
  assert.match(JSON.stringify(search), /quartzamberzeta/);
  const diagnostics = await client.request("tools/call", { name: "ctx_doctor", arguments: {} });
  assert.equal(JSON.parse(diagnostics.content[0].text).native, "PASS");
  await client.close();

  client = mcpClient(f);
  await client.initialize();
  const recovered = await client.request("tools/call", { name: "ctx_search", arguments: { queries: ["quartzamberzeta"], source: "aib-runtime-acceptance" } });
  assert.notEqual(recovered.isError, true, JSON.stringify(recovered));
  assert.match(JSON.stringify(recovered), /quartzamberzeta/);
  const purge = await client.request("tools/call", { name: "ctx_purge", arguments: { confirm: true, scope: "project" } });
  assert.notEqual(purge.isError, true, JSON.stringify(purge));
  await client.close();
  for (const [file, bytes] of before) assert.deepEqual(fs.readFileSync(file), bytes, file);
  assert.equal(fs.existsSync(standalone), false, "Independent plugin cache must not be repaired");
  assert.equal(fs.existsSync(path.join(f.config, "hooks")), false);
  assert.equal(fs.existsSync(path.join(f.project, "CLAUDE.md")), false);
  assert.equal(fs.existsSync(path.join(f.project, "AGENTS.md")), false);
  assert.equal(fs.existsSync(networkLog), false, "No implicit startup/tool-output update requests");
});
