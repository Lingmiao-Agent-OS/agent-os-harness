// lib.mjs — codebase-memory-mcp 二进制管理共享库
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = 'DeusData/codebase-memory-mcp';
const MIRROR = 'https://ghproxy.cn/';
export const CACHE_ROOT = path.join(os.homedir(), '.cache', 'codebase-memory-mcp');
export const LOG = path.join(CACHE_ROOT, 'aib-ensure-binary.log');

const ARCH_MAP = { arm64: 'arm64', x64: 'amd64' };
const OS_MAP = { darwin: 'darwin', linux: 'linux', win32: 'windows' };

export function resolveAsset(platform, arch) {
  const o = OS_MAP[platform], a = ARCH_MAP[arch];
  if (!o || !a) throw new Error(`unsupported platform/arch: ${platform}/${arch}`);
  const isZip = platform === 'win32';
  const ext = isZip ? 'zip' : 'tar.gz';
  return { asset: `codebase-memory-mcp-${o}-${a}.${ext}`, isZip };
}

export function downloadUrls(version, asset) {
  const official = `https://github.com/${REPO}/releases/download/v${version}/${asset}`;
  return [official, `${MIRROR}${official}`];
}

export function cacheBinPath(version, platform = process.platform) {
  const exe = platform === 'win32' ? '.exe' : '';
  return path.join(CACHE_ROOT, 'bin', version, `codebase-memory-mcp${exe}`);
}

export function readPinVersion() {
  const raw = fs.readFileSync(path.join(HERE, 'version.json'), 'utf8');
  return JSON.parse(raw).version;
}

// ── Task 2: 下载、解压与 ensureBinary 编排 ──────────────────────────────────
import https from 'node:https';
import { execFileSync } from 'node:child_process';

export function log(msg) {
  try {
    fs.mkdirSync(CACHE_ROOT, { recursive: true });
    fs.appendFileSync(LOG, `[${new Date().toISOString()}] ${msg}\n`);
  } catch { /* 日志失败不阻塞 */ }
}

export function extractArchive(archivePath, destDir, isZip) {
  fs.mkdirSync(destDir, { recursive: true });
  // tar 在 macOS/Linux 自带；Windows 10+ 内置 bsdtar 支持 zip 与 tar.gz
  const tarArgs = isZip ? ['-xf', archivePath, '-C', destDir] : ['-xzf', archivePath, '-C', destDir];
  execFileSync('tar', tarArgs, { stdio: 'ignore' });
  const exe = process.platform === 'win32' ? '.exe' : '';
  const bin = path.join(destDir, `codebase-memory-mcp${exe}`);
  if (!fs.existsSync(bin)) {
    // 资源可能含顶层目录，递归查找二进制
    const found = findBinary(destDir, `codebase-memory-mcp${exe}`);
    if (found && found !== bin) fs.renameSync(found, bin);
  }
  if (!fs.existsSync(bin)) throw new Error('binary not found after extract');
  if (process.platform !== 'win32') fs.chmodSync(bin, 0o755);
}

function findBinary(dir, name) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isFile() && e.name === name) return p;
    if (e.isDirectory()) { const r = findBinary(p, name); if (r) return r; }
  }
  return null;
}

function fetchToFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const req = https.get(url, { headers: { 'User-Agent': 'aib-cmm' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        file.close(() => { fs.rmSync(dest, { force: true }); fetchToFile(res.headers.location, dest).then(resolve, reject); });
        return;
      }
      if (res.statusCode !== 200) { file.close(() => reject(new Error(`HTTP ${res.statusCode}`))); return; }
      res.on('error', (e) => { file.destroy(); reject(e); });
      file.on('error', (e) => { file.destroy(); reject(e); });
      res.pipe(file);
      file.on('finish', () => file.close(resolve));
    });
    req.on('error', (e) => { file.destroy(); reject(e); });
    req.setTimeout(60000, () => req.destroy(new Error('timeout')));
  });
}

export async function ensureBinary() {
  const version = readPinVersion();
  const binPath = cacheBinPath(version);
  if (fs.existsSync(binPath)) return { ok: true, binPath, downloaded: false };
  const { asset, isZip } = resolveAsset(process.platform, process.arch);
  const destDir = path.dirname(binPath);
  const tmpArchive = path.join(CACHE_ROOT, `.${asset}.${process.pid}.tmp`);
  for (const url of downloadUrls(version, asset)) {
    try {
      fs.mkdirSync(CACHE_ROOT, { recursive: true });
      await fetchToFile(url, tmpArchive);
      extractArchive(tmpArchive, destDir, isZip);
      fs.rmSync(tmpArchive, { force: true });
      log(`downloaded ${version} from ${url}`);
      return { ok: true, binPath, downloaded: true };
    } catch (e) {
      log(`download failed ${url}: ${e.message}`);
      fs.rmSync(tmpArchive, { force: true });
    }
  }
  return { ok: false, binPath, downloaded: false };
}
