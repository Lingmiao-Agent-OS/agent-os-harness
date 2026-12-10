import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export const providerRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (file) => {
  const value = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected a JSON object");
  return value;
};
const sha256 = (file) => createHash("sha256").update(fs.readFileSync(file)).digest("hex");

export function supportsNode(version = process.versions.node) {
  const [major, minor] = version.split(".").map(Number);
  return major > 22 || (major === 22 && minor >= 5);
}

// No filesystem writes, network requests, subprocesses or lifecycle imports.
// probeNative opens only an in-memory database; NOT_RUN is not availability proof.
export function inspectRuntime({ root = providerRoot, probeNative = false } = {}) {
  root = path.resolve(root);
  const checks = [];
  const check = (id, ok, detail) => checks.push({ id, status: ok ? "PASS" : "FAIL", detail });
  let manifest, pkg, lock;
  check("node", supportsNode(), `Node ${process.versions.node}; requires >=22.5.0`);
  for (const [name, assign] of [
    ["runtime-manifest.json", (value) => { manifest = value; }],
    ["package.json", (value) => { pkg = value; }],
    ["package-lock.json", (value) => { lock = value; }],
  ]) {
    try { assign(readJson(path.join(root, name))); check(name, true, "Readable JSON"); }
    catch (error) { check(name, false, error.message); }
  }
  if (pkg && (!Array.isArray(pkg.files) || pkg.files.length === 0 || !pkg.files.every((file) => typeof file === "string") || !pkg.dependencies || typeof pkg.dependencies !== "object")) {
    check("package-shape", false, "Expected package files and pinned dependencies");
    pkg = null;
  }
  if (manifest && (manifest.schemaVersion !== 1 || !/^[a-f0-9]{64}$/.test(manifest.integrity?.["server.bundle.mjs"] || "") || !/^[a-f0-9]{64}$/.test(manifest.integrity?.["package-lock.json"] || ""))) {
    check("manifest-shape", false, "Expected bundle and lock SHA-256 metadata");
    manifest = null;
  }
  if (pkg && manifest) {
    check("distribution", pkg.private === true && pkg.aib?.distribution === "embedded" && manifest.distribution === "aib-embedded", "AIB embedded distribution");
    check("version", pkg.version === manifest.upstream?.version, `Provider ${pkg.version}`);
    for (const file of pkg.files || []) {
      const safe = !path.isAbsolute(file) && !file.split(/[\\/]/).includes("..");
      check(`file:${file}`, safe && fs.existsSync(path.join(root, file)), safe ? "Required package file" : "Invalid package path");
    }
    for (const [file, expected] of Object.entries(manifest.integrity || {})) {
      const safe = !path.isAbsolute(file) && !file.split(/[\\/]/).includes("..");
      try { check(`integrity:${file}`, safe && sha256(path.join(root, file)) === expected, "SHA-256 matches the recorded vendor/lock content"); }
      catch (error) { check(`integrity:${file}`, false, error.message); }
    }
  }
  if (pkg && lock) {
    check("lockfile", lock.lockfileVersion === 3 && JSON.stringify(lock.packages?.[""]?.dependencies) === JSON.stringify(pkg.dependencies), "Lockfile matches exact direct dependencies");
    for (const [name, expected] of Object.entries(pkg.dependencies || {})) {
      try {
        const installed = readJson(path.join(root, "node_modules", name, "package.json"));
        check(`dependency:${name}`, installed.version === expected && lock.packages?.[`node_modules/${name}`]?.version === expected, `${installed.version}; expected ${expected}`);
      } catch (error) { check(`dependency:${name}`, false, `Dependency unavailable: ${error.code || error.message}`); }
    }
  }
  let native = "NOT_RUN";
  if (probeNative && checks.every((item) => item.status === "PASS")) {
    let db;
    try {
      const require = createRequire(path.join(root, "package.json"));
      const Database = require("better-sqlite3");
      db = new Database(":memory:");
      db.exec("CREATE VIRTUAL TABLE aib_probe USING fts5(content); INSERT INTO aib_probe VALUES ('aib sqlite probe')");
      const found = db.prepare("SELECT count(*) AS n FROM aib_probe WHERE aib_probe MATCH 'sqlite'").get();
      if (found.n !== 1) throw new Error("FTS5 query did not return the inserted row");
      native = "PASS";
      check("sqlite-fts5", true, "Native SQLite in-memory FTS5 create/insert/search passed");
    } catch (error) {
      native = "FAIL";
      check("sqlite-fts5", false, error.message);
    } finally { db?.close(); }
  }
  const ok = checks.every((item) => item.status === "PASS");
  return {
    component: "context-mode", mode: "embedded", version: pkg?.version || "unknown",
    nodeRequired: ">=22.5.0", ok, status: ok ? "READY" : "NOT_READY", native, checks,
    repair: { command: process.execPath, args: [path.join(root, "scripts", "setup.mjs"), "--confirm", "--json"] },
  };
}

function invokedDirectly() {
  try { return Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return false; }
}

if (invokedDirectly()) {
  const report = inspectRuntime({ probeNative: process.argv.includes("--probe-native") });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  process.exitCode = report.ok ? 0 : 1;
}
