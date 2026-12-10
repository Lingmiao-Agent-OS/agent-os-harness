#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { inspectRuntime, providerRoot, supportsNode } from "./runtime.mjs";
import {
  createInstallLockMetadata,
  installLockPath,
  installTimeouts,
  inspectInstallLock,
  recoverInstallLock,
  releaseInstallLock,
  updateInstallLock,
  writeInstallLock,
} from "./install-lock.mjs";

const args = process.argv.slice(2);
const unknown = args.filter((arg) => !["--confirm", "--json"].includes(arg));
const timeouts = installTimeouts();
const plan = {
  component: "context-mode",
  scope: providerRoot,
  command: ["npm", "ci", "--omit=dev", "--no-audit", "--no-fund"],
  writes: ["Provider-owned node_modules only; stage, verify and replace with rollback"],
  hostConfigurationWrites: [],
  timeouts: {
    npmInstallMs: timeouts.npmInstallMs,
    terminationGraceMs: timeouts.terminationGraceMs,
    cleanupGraceMs: timeouts.cleanupGraceMs,
    setupMs: timeouts.setupMs,
  },
};

function output(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function tail(value, limit = 4000) {
  const text = String(value || "");
  return text.length > limit ? text.slice(-limit) : text;
}

function npmCommand() {
  const npmCandidates = [
    process.env.npm_execpath,
    path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js"),
    path.resolve(path.dirname(process.execPath), "../lib/node_modules/npm/bin/npm-cli.js"),
  ].filter((file) => file && file.endsWith("npm-cli.js") && fs.existsSync(file));
  const npmCli = npmCandidates[0];
  return {
    command: npmCli ? process.execPath : process.platform === "win32" ? "npm.cmd" : "npm",
    args: [...(npmCli ? [npmCli] : []), ...plan.command.slice(1)],
    shell: !npmCli && process.platform === "win32",
  };
}

function terminateChild(child, signal) {
  if (!child?.pid) return false;
  try {
    if (process.platform !== "win32") {
      try { process.kill(-child.pid, signal); return true; } catch (error) { if (!["ESRCH", "EINVAL"].includes(error.code)) throw error; }
    }
    return child.kill(signal);
  } catch { return false; }
}

function runNpm({ command, args: npmArgs, cwd, env, lockPath, metadata, shell = false }) {
  return new Promise((resolve) => {
    updateInstallLock(lockPath, metadata, { phase: "npm-spawn", npmPid: null });
    let child;
    try {
      child = spawn(command, npmArgs, {
        cwd,
        env,
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
        shell,
        detached: process.platform !== "win32",
      });
    } catch (error) {
      resolve({ ok: false, error, timedOut: false, stdout: "", stderr: "" });
      return;
    }

    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let finished = false;
    let forceTimer;
    const timer = setTimeout(() => {
      timedOut = true;
      updateInstallLock(lockPath, metadata, { phase: "npm-terminate", npmPid: child.pid || null, timedOut: true });
      terminateChild(child, "SIGTERM");
      forceTimer = setTimeout(() => terminateChild(child, "SIGKILL"), timeouts.terminationGraceMs);
    }, timeouts.npmInstallMs);

    const finish = (result) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (forceTimer) clearTimeout(forceTimer);
      updateInstallLock(lockPath, metadata, { phase: "npm-finished", npmPid: null, timedOut });
      resolve({ ...result, timedOut, stdout, stderr });
    };
    child.stdout?.on("data", (chunk) => { stdout += chunk; });
    child.stderr?.on("data", (chunk) => { stderr += chunk; });
    child.once("error", (error) => finish({ ok: false, error, exitCode: child.exitCode, signal: child.signalCode }));
    child.once("close", (exitCode, signal) => finish({ ok: !timedOut && exitCode === 0, error: null, exitCode, signal }));
    updateInstallLock(lockPath, metadata, { phase: "npm-install", npmPid: child.pid || null });
  });
}

function cleanupStage(stage) {
  if (!stage) return { removed: true };
  try { fs.rmSync(stage, { recursive: true, force: true }); return { removed: true }; }
  catch (error) { return { removed: false, path: stage, error: error.code || error.message }; }
}

async function run() {
  if (unknown.length || !supportsNode()) {
    output({ status: "failed", changed: false, plan, error: unknown.length ? `Unknown argument: ${unknown.join(", ")}` : "Node >=22.5.0 is required", failure: { stage: "preflight", timedOut: false } });
    return 1;
  }
  if (!args.includes("--confirm")) {
    output({ status: "planned", changed: false, plan, report: inspectRuntime() });
    return 0;
  }

  const lockPath = installLockPath(providerRoot);
  const recovery = recoverInstallLock(providerRoot);
  if (recovery.status === "active" || recovery.status === "blocked") {
    output({ status: "blocked", changed: false, plan, error: recovery.reason, failure: { stage: "lock", timedOut: false }, lock: recovery });
    return 1;
  }

  let lockFd;
  let stage;
  let previous;
  let promoted = false;
  let preserveRecovery = false;
  let metadata;
  let response;
  let exitCode = 0;
  try {
    // The recovery check above is advisory. wx remains the authoritative
    // atomic acquisition and protects against two Doctor processes racing.
    lockFd = fs.openSync(lockPath, "wx", 0o600);
    metadata = createInstallLockMetadata(providerRoot);
    writeInstallLock(lockFd, metadata);
    updateInstallLock(lockPath, metadata, { phase: "prepare" });
    stage = fs.mkdtempSync(path.join(providerRoot, ".aib-context-mode-install-"));
    updateInstallLock(lockPath, metadata, { phase: "stage", stage });

    const pkg = JSON.parse(fs.readFileSync(path.join(providerRoot, "package.json"), "utf8"));
    for (const file of ["package.json", ...pkg.files]) {
      if (path.isAbsolute(file) || file.split(/[\\/]/).includes("..")) throw Object.assign(new Error("Invalid embedded package file path"), { stage: "prepare" });
      const target = path.join(stage, file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(providerRoot, file), target);
    }

    const npm = npmCommand();
    const installed = await runNpm({
      command: npm.command,
      args: npm.args,
      cwd: stage,
      env: { ...process.env, npm_config_update_notifier: "false" },
      lockPath,
      metadata,
      shell: npm.shell,
    });
    if (!installed.ok) {
      const code = installed.error?.code || (installed.timedOut ? "INSTALL_TIMEOUT" : "NPM_INSTALL_FAILED");
      const message = installed.error?.message || tail(installed.stderr) || `exit ${installed.exitCode}`;
      throw Object.assign(new Error(`Pinned dependency installation failed: ${message}`), {
        stage: "npm-install",
        code,
        timedOut: installed.timedOut,
        timeoutMs: installed.timedOut ? timeouts.npmInstallMs : undefined,
        exitCode: installed.exitCode,
        signal: installed.signal,
        stderr: tail(installed.stderr),
      });
    }

    updateInstallLock(lockPath, metadata, { phase: "validate-staged", npmPid: null });
    const staged = inspectRuntime({ root: stage, probeNative: true });
    if (!staged.ok || staged.native !== "PASS") throw Object.assign(new Error(`Staged runtime validation failed: ${JSON.stringify(staged.checks.filter((item) => item.status === "FAIL"))}`), { stage: "validate-staged", report: staged });

    updateInstallLock(lockPath, metadata, { phase: "promote" });
    const target = path.join(providerRoot, "node_modules");
    if (fs.existsSync(target)) {
      previous = path.join(stage, "previous-node_modules");
      updateInstallLock(lockPath, metadata, { phase: "promote", target, previous, hadPrevious: true, promoted: false });
      fs.renameSync(target, previous);
    } else {
      updateInstallLock(lockPath, metadata, { phase: "promote", target, hadPrevious: false, promoted: false });
    }
    try {
      fs.renameSync(path.join(stage, "node_modules"), target);
      promoted = true;
      updateInstallLock(lockPath, metadata, { phase: "validate-installed", target, previous, hadPrevious: Boolean(previous), promoted: true });
    } catch (error) {
      if (previous) fs.renameSync(previous, target);
      throw Object.assign(error, { stage: "promote" });
    }
    const report = inspectRuntime({ probeNative: true });
    if (!report.ok || report.native !== "PASS") {
      fs.rmSync(target, { recursive: true, force: true });
      if (previous) fs.renameSync(previous, target);
      promoted = false;
      throw Object.assign(new Error(`Installed runtime validation failed; previous dependencies restored: ${JSON.stringify(report.checks.filter((item) => item.status === "FAIL"))}`), { stage: "validate-installed", report });
    }
    response = { status: "installed", changed: true, plan, report, ...(recovery.status === "recovered" ? { recoveredLock: recovery } : {}) };
  } catch (error) {
    exitCode = 1;
    if (error.code === "EEXIST") {
      const lock = inspectInstallLock(providerRoot);
      response = {
        status: lock.status === "active" || lock.status === "blocked" ? "blocked" : "failed",
        changed: false,
        plan,
        error: lock.reason || "LOCK_ACQUIRE_FAILED",
        failure: { stage: "lock", code: lock.reason || "LOCK_ACQUIRE_FAILED", timedOut: false },
        lock,
      };
    }
    let rollback;
    if (!response && previous && fs.existsSync(previous)) {
      try {
        const target = path.join(providerRoot, "node_modules");
        if (promoted) fs.rmSync(target, { recursive: true, force: true });
        fs.renameSync(previous, target);
        promoted = false;
        rollback = { status: "restored" };
      } catch (rollbackError) {
        // Keep the last known dependencies and lock if a filesystem error
        // prevents rollback; never delete the only remaining good copy.
        preserveRecovery = true;
        rollback = { status: "blocked", backup: previous, error: rollbackError.code || rollbackError.message };
      }
    }
    if (!response) response = {
      status: "failed",
      changed: false,
      plan,
      error: error.message,
      failure: {
        stage: error.stage || "setup",
        code: error.code || "SETUP_FAILED",
        timedOut: error.timedOut === true,
        ...(error.timeoutMs ? { timeoutMs: error.timeoutMs } : {}),
        ...(error.exitCode !== undefined ? { exitCode: error.exitCode } : {}),
        ...(error.signal ? { signal: error.signal } : {}),
        ...(error.stderr ? { stderr: error.stderr } : {}),
        ...(error.report ? { report: error.report } : {}),
      },
      ...(rollback ? { rollback } : {}),
      ...(recovery.status === "recovered" ? { recoveredLock: recovery } : {}),
    };
  } finally {
    if (metadata) updateInstallLock(lockPath, metadata, { phase: "cleanup", npmPid: null });
    const stageCleanup = metadata ? (preserveRecovery ? { removed: false, preserved: true, path: stage } : cleanupStage(stage)) : null;
    if (stageCleanup && !stageCleanup.removed) preserveRecovery = true;
    const lockCleanup = metadata ? releaseInstallLock({ lockPath, lockFd, metadata }) : null;
    if (response && metadata) {
      response.cleanup = { stage: stageCleanup };
      response.lock = {
        status: lockCleanup.removed ? "released" : "preserved",
        path: lockPath,
        ...(lockCleanup.preserved ? { reason: lockCleanup.error || "LOCK_CHANGED_DURING_CLEANUP" } : {}),
      };
    }
  }

  if (!response) {
    // wx can fail after the recovery probe because another installer won the
    // race. Report its current lock state without deleting it.
    const lock = inspectInstallLock(providerRoot);
    output({ status: lock.status === "active" || lock.status === "blocked" ? "blocked" : "failed", changed: false, plan, error: lock.reason || "LOCK_ACQUIRE_FAILED", failure: { stage: "lock", timedOut: false }, lock });
    return 1;
  }
  output(response);
  return exitCode;
}

function invokedDirectly() {
  try { return Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return false; }
}

if (invokedDirectly()) process.exitCode = await run();
