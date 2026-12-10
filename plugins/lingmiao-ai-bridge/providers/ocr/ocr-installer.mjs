import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const hash = (value) => crypto.createHash('sha256').update(value).digest('hex');
const fail = (code) => { const error = new Error(code); error.code = code; throw error; };
const binaryName = () => process.platform === 'win32' ? 'ocr.exe' : 'ocr';
const providerDirectory = (dataDir) => path.join(dataDir, 'providers', 'ocr');

function metadataText(file) {
  try {
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink()) fail('UNSAFE_OCR_METADATA');
    return fs.readFileSync(file, 'utf8');
  } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

function readJSON(file) {
  const text = metadataText(file);
  if (text === null) return null;
  try { return JSON.parse(text); } catch { return fail('INVALID_OCR_METADATA'); }
}

function privateDirectory(directory) {
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const stat = fs.lstatSync(directory);
  if (!stat.isDirectory() || stat.isSymbolicLink()) fail('UNSAFE_OCR_DIRECTORY');
  if (process.platform !== 'win32') fs.chmodSync(directory, 0o700);
}

function atomicJSON(file, value, expected) {
  const current = metadataText(file);
  if (expected !== undefined && hash(current || '') !== expected) fail('OCR_CONCURRENT_CHANGE');
  const temp = `${file}.${crypto.randomUUID()}.tmp`;
  try {
    const fd = fs.openSync(temp, 'wx', 0o600);
    try { fs.writeFileSync(fd, JSON.stringify(value, null, 2) + '\n'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    const latest = metadataText(file);
    if (expected !== undefined && hash(latest || '') !== expected) fail('OCR_CONCURRENT_CHANGE');
    fs.renameSync(temp, file);
  } finally { try { fs.unlinkSync(temp); } catch (error) { if (error.code !== 'ENOENT') throw error; } }
}

function shaFile(file) {
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.isSymbolicLink()) fail('UNSAFE_OCR_BINARY');
  const fd = fs.openSync(file, 'r');
  const digest = crypto.createHash('sha256'), buffer = Buffer.alloc(1024 * 1024);
  try { let count; while ((count = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) digest.update(buffer.subarray(0, count)); }
  finally { fs.closeSync(fd); }
  return digest.digest('hex');
}

function activeRecord(dataDir, { verify = true } = {}) {
  if (!dataDir) return null;
  const directory = providerDirectory(dataDir), record = readJSON(path.join(directory, 'active.json'));
  if (!record) return null;
  if (record.schemaVersion !== 1 || record.owner !== 'aib-doctor' || record.component !== 'ocr' || typeof record.relativeBinary !== 'string' || !/^[a-f0-9]{64}$/.test(record.sha256 || '') || path.isAbsolute(record.relativeBinary) || record.relativeBinary.split(/[\\/]/).includes('..') || !record.relativeBinary.startsWith('versions/')) fail('INVALID_OCR_OWNERSHIP');
  const binary = path.resolve(directory, record.relativeBinary);
  if (!binary.startsWith(path.resolve(directory) + path.sep)) fail('INVALID_OCR_OWNERSHIP');
  if (verify && !fs.realpathSync(binary).startsWith(fs.realpathSync(directory) + path.sep)) fail('INVALID_OCR_OWNERSHIP');
  if (verify && shaFile(binary) !== record.sha256) fail('OCR_CHECKSUM_MISMATCH');
  return { ...record, binary };
}

export function managedOcrBinary(dataDir) { return activeRecord(dataDir); }

export function readOcrRelease(pluginRoot) {
  const pin = readJSON(path.join(pluginRoot, 'providers', 'ocr', 'release.json'));
  const platform = `${process.platform}-${process.arch}`;
  const asset = pin?.assets?.[platform];
  if (!pin || pin.schemaVersion !== 1 || pin.repository !== 'alibaba/open-code-review' || !/^v\d+\.\d+\.\d+$/.test(pin.version || '') || !/^[a-f0-9]{40}$/.test(pin.commit || '') || pin.license !== 'Apache-2.0') fail('INVALID_OCR_RELEASE_PIN');
  if (!asset) fail('UNSUPPORTED_OCR_PLATFORM');
  if (!/^[a-f0-9]{64}$/.test(asset.sha256 || '') || !Number.isSafeInteger(asset.bytes) || asset.bytes <= 0 || asset.bytes > 128 * 1024 * 1024 || path.basename(asset.name) !== asset.name || asset.url !== `https://github.com/alibaba/open-code-review/releases/download/${pin.version}/${asset.name}`) fail('INVALID_OCR_ASSET_PIN');
  return { pin, asset, platform };
}

async function downloadAsset(asset, destination, localFile) {
  const fd = fs.openSync(destination, 'wx', 0o600);
  const digest = crypto.createHash('sha256');
  let size = 0;
  const consume = (chunk) => { size += chunk.length; if (size > asset.bytes) fail('OCR_ASSET_SIZE_MISMATCH'); digest.update(chunk); fs.writeFileSync(fd, chunk); };
  try {
    if (localFile) {
      const input = fs.openSync(localFile, 'r'), buffer = Buffer.alloc(1024 * 1024);
      try { let count; while ((count = fs.readSync(input, buffer, 0, buffer.length, null)) > 0) consume(buffer.subarray(0, count)); } finally { fs.closeSync(input); }
    } else {
      let url = asset.url, response;
      const signal = AbortSignal.timeout(60000);
      for (let redirects = 0; redirects < 5; redirects++) {
        const parsed = new URL(url);
        if (parsed.protocol !== 'https:' || !['github.com', 'release-assets.githubusercontent.com', 'objects.githubusercontent.com'].includes(parsed.hostname)) fail('OCR_UNTRUSTED_REDIRECT');
        response = await fetch(url, { redirect: 'manual', signal, headers: { Accept: 'application/octet-stream' } });
        if ([301, 302, 303, 307, 308].includes(response.status)) {
          const location = response.headers.get('location'); await response.body?.cancel();
          if (!location) fail('OCR_DOWNLOAD_FAILED');
          url = new URL(location, url).href; response = null; continue;
        }
        break;
      }
      if (!response?.ok || !response.body) fail('OCR_DOWNLOAD_FAILED');
      const reader = response.body.getReader();
      try { for (;;) { const chunk = await reader.read(); if (chunk.done) break; consume(chunk.value); } }
      finally { await reader.cancel().catch(() => {}); }
    }
    fs.fsyncSync(fd);
    if (size !== asset.bytes) fail('OCR_ASSET_SIZE_MISMATCH');
    if (digest.digest('hex') !== asset.sha256) fail('OCR_CHECKSUM_MISMATCH');
  } finally { fs.closeSync(fd); }
  fs.chmodSync(destination, 0o700);
}

function probeInstallation(binary, temporary, env, probe) {
  const root = path.join(temporary, 'probe-repository'), home = path.join(temporary, 'probe-home');
  privateDirectory(root); privateDirectory(home);
  const emptyConfig = path.join(temporary, 'empty-git-config');
  fs.writeFileSync(emptyConfig, '', { mode: 0o600 });
  const probeEnv = { ...Object.fromEntries(Object.entries(env).filter(([name]) => !name.startsWith('GIT_'))), HOME: home, USERPROFILE: home, GIT_CONFIG_GLOBAL: emptyConfig, GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0', OCR_NO_UPDATE: '1', AIB_OCR_BIN: binary };
  const runGit = (args) => {
    const result = spawnSync('git', args, { cwd: root, env: probeEnv, encoding: 'utf8', input: '', timeout: 10000, maxBuffer: 65536, windowsHide: true, shell: false });
    if (result.error || result.status !== 0) fail('OCR_GIT_PROBE_FAILED');
    return result.stdout;
  };
  const version = runGit(['--version']).match(/(\d+)\.(\d+)\.(\d+)/);
  if (!version || Number(version[1]) < 2 || (Number(version[1]) === 2 && Number(version[2]) < 41)) fail('OCR_REQUIRES_GIT_2_41');
  runGit(['-c', 'init.templateDir=', 'init', '--quiet']);
  fs.writeFileSync(path.join(root, 'README.md'), '# AIB provider probe\n');
  runGit(['add', '--', 'README.md']);
  runGit(['-c', 'user.name=AIB Doctor', '-c', 'user.email=aib-doctor@invalid', '-c', 'commit.gpgsign=false', '-c', `core.hooksPath=${home}`, 'commit', '--no-verify', '--quiet', '-m', 'AIB OCR capability fixture']);
  fs.appendFileSync(path.join(root, 'README.md'), 'A deterministic delegation check.\n');
  const inspection = probe({ root, env: probeEnv, probe: true });
  if (!inspection.ok || inspection.probe !== 'PASS') fail('OCR_DELEGATION_PROBE_FAILED');
  return { status: 'PASS', scope: 'temporary Git fixture', schemaVersion: inspection.schemaVersion, version: inspection.version, preview: 'PASS', rules: 'PASS' };
}

export async function installOCR({ context, operation = 'install', confirm = false, env = process.env, probe }) {
  const common = { component: 'ocr', operation, changed: false, executed: false };
  let release;
  try { release = readOcrRelease(context.pluginRoot); }
  catch (error) { return { ...common, status: 'blocked', error: true, reason: error.code || 'OCR_RELEASE_PIN_UNAVAILABLE' }; }
  const { pin, asset, platform } = release;
  const directory = providerDirectory(context.dataDir), activeFile = path.join(directory, 'active.json');
  const plan = { scope: directory, version: pin.version, sourceCommit: pin.commit, source: asset.url, sha256: asset.sha256, platform, license: pin.license, mode: 'delegation', preserve: 'Existing active version, unrelated executables, shell PATH, user credentials and host hooks.', offlineAsset: env.AIB_OCR_ASSET_FILE ? 'Local asset will be checked against the same pinned SHA256.' : undefined };
  if (!confirm) return { ...common, status: 'planned', plan, reason: 'Download and install the fixed OCR release only after --confirm.' };
  const token = crypto.randomUUID(), lockFile = path.join(directory, 'install.lock');
  let lock, staging, promoted, activated = false, keepLock = false, previous, beforeText = '', activationHash, backupFile;
  try {
    privateDirectory(context.dataDir);
    privateDirectory(path.join(context.dataDir, 'providers'));
    privateDirectory(directory);
    try { lock = fs.openSync(lockFile, 'wx', 0o600); } catch (error) { if (error.code === 'EEXIST') fail('OCR_INSTALL_LOCKED'); throw error; }
    fs.writeFileSync(lock, JSON.stringify({ token, pid: process.pid, createdAt: new Date().toISOString() }));
    fs.closeSync(lock); lock = undefined;
    common.executed = true;
    previous = activeRecord(context.dataDir, { verify: false });
    beforeText = metadataText(activeFile) || '';
    staging = path.join(directory, `.staging-${token}`);
    privateDirectory(staging);
    if (previous && previous.version === pin.version && previous.sha256 === asset.sha256) {
      let intact = false; try { intact = shaFile(previous.binary) === asset.sha256; } catch { /* Repair from the pinned release below. */ }
      if (intact) {
        const validation = probeInstallation(previous.binary, staging, env, probe);
        if (validation.version !== pin.version.slice(1)) fail('OCR_VERSION_MISMATCH');
        return { ...common, status: 'current', binary: previous.binary, validation, plan, reason: 'The pinned OCR binary and deterministic delegation commands are already verified.' };
      }
    }
    const binary = path.join(staging, binaryName());
    await downloadAsset(asset, binary, env.AIB_OCR_ASSET_FILE);
    const validation = probeInstallation(binary, staging, env, probe);
    if (validation.version !== pin.version.slice(1)) fail('OCR_VERSION_MISMATCH');
    // Probe data is temporary. Only the verified binary, license, and receipt enter the installation.
    fs.rmSync(path.join(staging, 'probe-repository'), { recursive: true });
    fs.rmSync(path.join(staging, 'probe-home'), { recursive: true });
    fs.unlinkSync(path.join(staging, 'empty-git-config'));
    fs.copyFileSync(path.join(context.pluginRoot, 'providers', 'ocr', 'LICENSE'), path.join(staging, 'LICENSE'));
    const versionId = `${pin.version}-${asset.sha256.slice(0, 12)}-${token}`;
    const record = { schemaVersion: 1, owner: 'aib-doctor', component: 'ocr', version: pin.version, sourceCommit: pin.commit, source: asset.url, sha256: asset.sha256, platform, license: pin.license, mode: 'delegation', relativeBinary: `versions/${versionId}/${binaryName()}`, installedAt: new Date().toISOString(), validation };
    atomicJSON(path.join(staging, 'receipt.json'), record);
    privateDirectory(path.join(directory, 'versions'));
    if (previous) {
      privateDirectory(path.join(directory, 'backups'));
      backupFile = path.join(directory, 'backups', `${Date.now()}-${token}.json`);
      atomicJSON(backupFile, previous);
    }
    promoted = path.join(directory, 'versions', versionId);
    fs.renameSync(staging, promoted); staging = null;
    atomicJSON(activeFile, record, hash(beforeText)); activated = true;
    activationHash = hash(JSON.stringify(record, null, 2) + '\n');
    const installed = activeRecord(context.dataDir);
    if (installed.sha256 !== asset.sha256 || installed.relativeBinary !== record.relativeBinary) fail('OCR_ACTIVATION_VERIFY_FAILED');
    return { ...common, changed: true, status: 'installed', binary: installed.binary, version: pin.version, validation, backupPath: backupFile || null, plan, reason: 'Pinned bytes passed SHA256 and real delegation probes before activation. The previous version remains available for recovery.' };
  } catch (error) {
    if (activated) {
      try {
        if (previous) atomicJSON(activeFile, previous, activationHash);
        else {
          if (hash(fs.readFileSync(activeFile, 'utf8')) !== activationHash) fail('OCR_CONCURRENT_CHANGE');
          fs.unlinkSync(activeFile);
        }
        activated = false;
      } catch { keepLock = true; }
    }
    return { ...common, changed: activated, status: 'failed', error: true, reason: error.code || 'OCR_INSTALL_FAILED', previousVersion: previous?.version || null, backupPath: backupFile || null, ...(keepLock ? { recovery: { activeFile, versionDirectory: promoted, lockFile } } : {}), plan };
  } finally {
    if (lock !== undefined) fs.closeSync(lock);
    if (staging) fs.rmSync(staging, { recursive: true, force: true });
    if (promoted && !activated) fs.rmSync(promoted, { recursive: true, force: true });
    if (!keepLock) {
      try { if (readJSON(lockFile)?.token === token) fs.unlinkSync(lockFile); } catch { /* Do not remove someone else's lock. */ }
    }
  }
}
