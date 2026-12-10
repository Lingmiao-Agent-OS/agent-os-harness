import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";

export const INSTALL_LOCK_FILE = ".aib-context-mode-install.lock";
export const INSTALL_LOCK_OWNER = "aib-context-mode-setup";
export const INSTALL_LOCK_SCHEMA = 1;

// A slow native-module download can legitimately take several minutes. The
// Doctor timeout is derived from this budget so setup has time to terminate
// npm and remove its own lock before the parent is allowed to stop it.
export const DEFAULT_NPM_INSTALL_TIMEOUT_MS = 300_000;
export const DEFAULT_TERMINATION_GRACE_MS = 8_000;
export const DEFAULT_SETUP_CLEANUP_GRACE_MS = 30_000;
export const DEFAULT_DOCTOR_SETUP_GRACE_MS = 5_000;

function positiveInteger(value, fallback) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

function canonicalPath(value) {
  const resolved = path.resolve(value);
  try { return fs.realpathSync(resolved); } catch { return resolved; }
}

export function installTimeouts(env = process.env) {
  const npmInstallMs = positiveInteger(env.AIB_CONTEXT_MODE_NPM_TIMEOUT_MS, DEFAULT_NPM_INSTALL_TIMEOUT_MS);
  const terminationGraceMs = positiveInteger(env.AIB_CONTEXT_MODE_TERMINATION_GRACE_MS, DEFAULT_TERMINATION_GRACE_MS);
  const cleanupGraceMs = positiveInteger(env.AIB_CONTEXT_MODE_CLEANUP_GRACE_MS, DEFAULT_SETUP_CLEANUP_GRACE_MS);
  const minimumSetupMs = npmInstallMs + terminationGraceMs + cleanupGraceMs;
  const requestedSetupMs = positiveInteger(env.AIB_CONTEXT_MODE_SETUP_TIMEOUT_MS, minimumSetupMs);
  const setupMs = Math.max(requestedSetupMs, minimumSetupMs);
  const doctorGraceMs = positiveInteger(env.AIB_CONTEXT_MODE_DOCTOR_GRACE_MS, DEFAULT_DOCTOR_SETUP_GRACE_MS);
  return { npmInstallMs, terminationGraceMs, cleanupGraceMs, setupMs, doctorGraceMs, doctorMs: setupMs + doctorGraceMs };
}

export function installLockPath(providerRoot) {
  return path.join(canonicalPath(providerRoot), INSTALL_LOCK_FILE);
}

function safePid(value) {
  return Number.isInteger(value) && value > 0 && value <= 0x7fffffff ? value : null;
}

function readLockFile(lockPath) {
  let stat;
  try {
    stat = fs.statSync(lockPath);
  } catch (error) {
    if (error.code === "ENOENT") return { status: "absent", path: lockPath };
    return { status: "blocked", path: lockPath, reason: "LOCK_STAT_FAILED", detail: error.code || error.message };
  }
  try {
    const content = fs.readFileSync(lockPath, "utf8");
    let metadata = null;
    try { metadata = JSON.parse(content); } catch { /* Legacy locks were empty files. */ }
    return { status: "present", path: lockPath, content, metadata, bytes: stat.size, mtimeMs: stat.mtimeMs };
  } catch (error) {
    return { status: "blocked", path: lockPath, reason: "LOCK_READ_FAILED", detail: error.code || error.message };
  }
}

function processState(pid) {
  pid = safePid(pid);
  if (!pid) return { state: "absent" };
  try {
    process.kill(pid, 0);
    return { state: "alive", pid };
  } catch (error) {
    if (error.code === "ESRCH") return { state: "dead", pid };
    if (error.code === "EPERM") return { state: "alive", pid, inaccessible: true };
    return { state: "unknown", pid, error: error.code || error.message };
  }
}

function activeSetupProcess(providerRoot) {
  if (process.platform === "win32") return { state: "unknown", reason: "PROCESS_SCAN_UNAVAILABLE" };
  const result = spawnSync("ps", ["-axo", "pid=,command="], { encoding: "utf8", timeout: 2000, windowsHide: true, shell: false });
  if (result.error || result.status !== 0) return { state: "unknown", reason: result.error?.code || "PROCESS_SCAN_FAILED" };
  const root = canonicalPath(providerRoot);
  for (const line of String(result.stdout || "").split(/\r?\n/)) {
    const match = line.trim().match(/^(\d+)\s+(.*)$/);
    if (!match) continue;
    const pid = Number(match[1]);
    const command = match[2];
    if (pid === process.pid || !command.includes("context-mode/scripts/setup.mjs")) continue;
    if (command.includes(root)) return { state: "alive", pid, command: command.slice(0, 240) };
  }
  return { state: "dead" };
}

function publicMetadata(metadata) {
  if (!metadata || typeof metadata !== "object") return undefined;
  return {
    schemaVersion: metadata.schemaVersion,
    owner: metadata.owner,
    pid: safePid(metadata.pid),
    npmPid: safePid(metadata.npmPid),
    providerRoot: typeof metadata.providerRoot === "string" ? metadata.providerRoot : undefined,
    stage: typeof metadata.stage === "string" ? metadata.stage : undefined,
    target: typeof metadata.target === "string" ? metadata.target : undefined,
    previous: typeof metadata.previous === "string" ? metadata.previous : undefined,
    hadPrevious: metadata.hadPrevious === true,
    promoted: metadata.promoted === true,
    phase: typeof metadata.phase === "string" ? metadata.phase : undefined,
    startedAt: typeof metadata.startedAt === "string" ? metadata.startedAt : undefined,
    timedOut: metadata.timedOut === true,
  };
}

function isOwnMetadata(metadata, providerRoot) {
  return metadata && metadata.schemaVersion === INSTALL_LOCK_SCHEMA && metadata.owner === INSTALL_LOCK_OWNER && canonicalPath(metadata.providerRoot || "") === canonicalPath(providerRoot);
}

/**
 * Inspect without changing anything. A lock is recoverable only when the
 * installer identity is known and every recorded process is confirmed dead.
 */
export function inspectInstallLock(providerRoot) {
  const lockPath = installLockPath(providerRoot);
  const lock = readLockFile(lockPath);
  if (lock.status === "absent") return lock;
  if (lock.status === "blocked") return lock;

  if (isOwnMetadata(lock.metadata, providerRoot)) {
    // A lock written by this installer always has a setup PID. Treat missing
    // identity data as unowned so Doctor cannot guess that it is safe to take.
    if (!safePid(lock.metadata.pid) || (lock.metadata.npmPid !== null && lock.metadata.npmPid !== undefined && !safePid(lock.metadata.npmPid))) {
      return { status: "blocked", path: lockPath, safeToRecover: false, reason: "LOCK_OWNER_UNKNOWN", ownerConfirmed: false, metadata: publicMetadata(lock.metadata) };
    }
    if ((lock.metadata.phase === "npm-spawn" || lock.metadata.phase === "npm-install" || lock.metadata.phase === "npm-terminate") && (lock.metadata.npmPid === null || lock.metadata.npmPid === undefined)) {
      return { status: "blocked", path: lockPath, safeToRecover: false, reason: "LOCK_PROCESS_UNKNOWN", ownerConfirmed: true, metadata: publicMetadata(lock.metadata) };
    }
    const processes = [processState(lock.metadata.pid), processState(lock.metadata.npmPid)].filter((item) => item.state !== "absent");
    if (processes.some((item) => item.state === "alive")) {
      return { status: "active", path: lockPath, safeToRecover: false, reason: "LOCK_ACTIVE", ownerConfirmed: true, metadata: publicMetadata(lock.metadata), processes };
    }
    if (processes.some((item) => item.state === "unknown")) {
      return { status: "blocked", path: lockPath, safeToRecover: false, reason: "LOCK_PROCESS_UNKNOWN", ownerConfirmed: true, metadata: publicMetadata(lock.metadata), processes };
    }
    return { status: "stale", path: lockPath, safeToRecover: true, reason: "LOCK_OWNER_EXITED", ownerConfirmed: true, metadata: publicMetadata(lock.metadata), processes };
  }

  // Releases before lock metadata was introduced created an empty file. It is
  // safe to recover that legacy form only when no setup process for this
  // provider can be found. Any non-empty or malformed lock remains blocked.
  if (lock.bytes === 0) {
    const active = activeSetupProcess(providerRoot);
    if (active.state === "alive") return { status: "active", path: lockPath, safeToRecover: false, reason: "LOCK_ACTIVE_UNVERIFIED", ownerConfirmed: false, process: active };
    if (active.state === "unknown") return { status: "blocked", path: lockPath, safeToRecover: false, reason: "LOCK_OWNER_UNKNOWN", ownerConfirmed: false, process: active };
    return { status: "stale", path: lockPath, safeToRecover: true, reason: "LEGACY_LOCK_OWNER_EXITED", ownerConfirmed: true, legacy: true };
  }
  return { status: "blocked", path: lockPath, safeToRecover: false, reason: "LOCK_OWNER_UNKNOWN", ownerConfirmed: false, metadata: publicMetadata(lock.metadata) };
}

export function recoverInstallLock(providerRoot) {
  const inspection = inspectInstallLock(providerRoot);
  if (!inspection.safeToRecover) return inspection;
  const observed = readLockFile(inspection.path);
  const expectedToken = observed.status === "present" ? observed.metadata?.token : undefined;
  const verifyCurrent = () => {
    const current = readLockFile(inspection.path);
    if (current.status !== "present") return current.status === "absent" ? { ...inspection, status: "absent", removed: false } : { ...inspection, status: "blocked", safeToRecover: false, reason: "LOCK_CHANGED_DURING_RECOVERY", removed: false };
    if (expectedToken) {
      let currentMetadata;
      try { currentMetadata = JSON.parse(current.content); } catch { currentMetadata = null; }
      if (currentMetadata?.token !== expectedToken) return { ...inspection, status: "blocked", safeToRecover: false, reason: "LOCK_CHANGED_DURING_RECOVERY", removed: false };
    } else if (current.bytes !== 0) {
      return { ...inspection, status: "blocked", safeToRecover: false, reason: "LOCK_CHANGED_DURING_RECOVERY", removed: false };
    }
    return null;
  };
  const changed = verifyCurrent();
  if (changed) return changed;
  const promotionRecovery = restorePromotedInstall(providerRoot, observed.metadata);
  if (promotionRecovery && !promotionRecovery.ok) {
    return { ...inspection, status: "blocked", safeToRecover: false, reason: "LOCK_ROLLBACK_FAILED", promotionRecovery, removed: false };
  }
  let stageCleanup;
  const stage = inspection.metadata?.stage;
  if (stage) stageCleanup = removeOwnedStage(providerRoot, stage);
  if (stageCleanup && !stageCleanup.removed) {
    return { ...inspection, status: "blocked", safeToRecover: false, reason: "LOCK_STAGE_CLEANUP_FAILED", stageCleanup, removed: false };
  }
  try {
    // Re-read immediately before unlinking. Another installer may have won
    // the race after the first inspection, and its lock must never be removed.
    const changedAfterCleanup = verifyCurrent();
    if (changedAfterCleanup) return changedAfterCleanup;
    fs.unlinkSync(inspection.path);
    return { ...inspection, status: "recovered", removed: true, ...(promotionRecovery ? { promotionRecovery } : {}), ...(stageCleanup ? { stageCleanup } : {}) };
  } catch (error) {
    if (error.code === "ENOENT") return { ...inspection, status: "absent", removed: false };
    return { ...inspection, status: "blocked", safeToRecover: false, reason: "LOCK_REMOVE_FAILED", detail: error.code || error.message, removed: false, ...(stageCleanup ? { stageCleanup } : {}) };
  }
}

function restorePromotedInstall(providerRoot, metadata) {
  if (!metadata || !["promote", "validate-installed"].includes(metadata.phase)) return null;
  const root = canonicalPath(providerRoot);
  const target = typeof metadata.target === "string" ? path.resolve(metadata.target) : path.join(root, "node_modules");
  const previous = typeof metadata.previous === "string" ? path.resolve(metadata.previous) : null;
  const targetRelative = path.relative(root, target);
  const previousRelative = previous ? path.relative(root, previous) : null;
  if (targetRelative !== "node_modules" || (previous && (!previousRelative || previousRelative.startsWith(".." + path.sep) || path.isAbsolute(previousRelative) || path.basename(previous) !== "previous-node_modules"))) {
    return { ok: false, reason: "UNSAFE_LOCK_ROLLBACK_PATH" };
  }
  try {
    const targetExists = fs.existsSync(target);
    const previousExists = Boolean(previous && fs.existsSync(previous));
    if (metadata.hadPrevious && previous && previousExists) {
      if (targetExists) fs.rmSync(target, { recursive: true, force: true });
      fs.renameSync(previous, target);
      return { ok: true, status: "restored", target };
    }
    if (!metadata.hadPrevious && targetExists) {
      fs.rmSync(target, { recursive: true, force: true });
      return { ok: true, status: "removed-unverified", target };
    }
    if (metadata.hadPrevious && !previousExists) {
      return metadata.promoted === false ? { ok: true, status: "unchanged" } : { ok: false, reason: "PREVIOUS_DEPENDENCIES_MISSING" };
    }
    return { ok: true, status: "unchanged" };
  } catch (error) {
    return { ok: false, reason: error.code || error.message, target, previous };
  }
}

function removeOwnedStage(providerRoot, stage) {
  const root = canonicalPath(providerRoot);
  const candidate = canonicalPath(stage);
  const relative = path.relative(root, candidate);
  if (!relative || relative.startsWith(".." + path.sep) || path.isAbsolute(relative) || !path.basename(candidate).startsWith(".aib-context-mode-install-")) {
    return { removed: false, reason: "UNSAFE_LOCK_STAGE" };
  }
  try {
    const stat = fs.lstatSync(candidate);
    if (!stat.isDirectory() || stat.isSymbolicLink()) return { removed: false, reason: "UNSAFE_LOCK_STAGE" };
    fs.rmSync(candidate, { recursive: true, force: true });
    return { removed: true, path: candidate };
  } catch (error) {
    if (error.code === "ENOENT") return { removed: true, path: candidate };
    return { removed: false, path: candidate, reason: error.code || error.message };
  }
}

export function createInstallLockMetadata(providerRoot) {
  return {
    schemaVersion: INSTALL_LOCK_SCHEMA,
    owner: INSTALL_LOCK_OWNER,
    token: randomUUID(),
    pid: process.pid,
    npmPid: null,
    providerRoot: canonicalPath(providerRoot),
    hostname: os.hostname(),
    startedAt: new Date().toISOString(),
    phase: "acquire",
    timedOut: false,
  };
}

export function writeInstallLock(fd, metadata) {
  const value = `${JSON.stringify(metadata)}\n`;
  fs.ftruncateSync(fd, 0);
  fs.writeSync(fd, value, 0, "utf8");
  fs.fsyncSync(fd);
}

export function updateInstallLock(lockPath, metadata, patch) {
  try {
    const current = JSON.parse(fs.readFileSync(lockPath, "utf8"));
    if (current.token !== metadata.token || current.pid !== metadata.pid) return false;
    const next = { ...current, ...patch };
    fs.writeFileSync(lockPath, `${JSON.stringify(next)}\n`, { mode: 0o600 });
    return true;
  } catch {
    return false;
  }
}

export function releaseInstallLock({ lockPath, lockFd, metadata }) {
  let closeError;
  try { if (lockFd !== undefined) fs.closeSync(lockFd); } catch (error) { closeError = error; }
  let removed = false;
  let preserved = false;
  let error;
  try {
    const current = JSON.parse(fs.readFileSync(lockPath, "utf8"));
    if (current.token !== metadata.token || current.pid !== metadata.pid) preserved = true;
    else { fs.unlinkSync(lockPath); removed = true; }
  } catch (caught) {
    if (caught.code === "ENOENT") removed = true;
    else { preserved = true; error = caught.code || caught.message; }
  }
  return { removed, preserved, ...(closeError ? { closeError: closeError.code || closeError.message } : {}), ...(error ? { error } : {}) };
}

