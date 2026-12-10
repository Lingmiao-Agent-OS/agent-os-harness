// __tests__/lib.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { resolveAsset, downloadUrls, cacheBinPath, readPinVersion } from '../lib.mjs';

test('resolveAsset maps platforms', () => {
  assert.deepEqual(resolveAsset('darwin', 'arm64'), { asset: 'codebase-memory-mcp-darwin-arm64.tar.gz', isZip: false });
  assert.deepEqual(resolveAsset('darwin', 'x64'), { asset: 'codebase-memory-mcp-darwin-amd64.tar.gz', isZip: false });
  assert.deepEqual(resolveAsset('linux', 'arm64'), { asset: 'codebase-memory-mcp-linux-arm64.tar.gz', isZip: false });
  assert.deepEqual(resolveAsset('linux', 'x64'), { asset: 'codebase-memory-mcp-linux-amd64.tar.gz', isZip: false });
  assert.deepEqual(resolveAsset('win32', 'x64'), { asset: 'codebase-memory-mcp-windows-amd64.zip', isZip: true });
  assert.deepEqual(resolveAsset('win32', 'arm64'), { asset: 'codebase-memory-mcp-windows-arm64.zip', isZip: true });
});

test('resolveAsset throws on unknown', () => {
  assert.throws(() => resolveAsset('sunos', 'mips'));
});

test('downloadUrls official first then mirror', () => {
  const urls = downloadUrls('0.8.1', 'codebase-memory-mcp-darwin-arm64.tar.gz');
  assert.equal(urls.length, 2);
  assert.equal(urls[0], 'https://github.com/DeusData/codebase-memory-mcp/releases/download/v0.8.1/codebase-memory-mcp-darwin-arm64.tar.gz');
  assert.ok(urls[1].startsWith('https://ghproxy.cn/'));
  assert.ok(urls[1].includes('github.com/DeusData'));
});

test('cacheBinPath adds .exe on win32', () => {
  const base = path.join(os.homedir(), '.cache', 'codebase-memory-mcp', 'bin', '0.8.1');
  assert.equal(cacheBinPath('0.8.1', 'darwin'), path.join(base, 'codebase-memory-mcp'));
  assert.equal(cacheBinPath('0.8.1', 'win32'), path.join(base, 'codebase-memory-mcp.exe'));
});

test('readPinVersion reads version.json', () => {
  assert.equal(readPinVersion(), '0.8.1');
});

// Task 2 tests
import { extractArchive, ensureBinary } from '../lib.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

test('extractArchive unpacks tar.gz and makes binary executable', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cmm-test-'));
  const srcDir = path.join(tmp, 'src');
  fs.mkdirSync(srcDir);
  fs.writeFileSync(path.join(srcDir, 'codebase-memory-mcp'), '#!/bin/sh\necho hi\n');
  const archive = path.join(tmp, 'a.tar.gz');
  execFileSync('tar', ['-czf', archive, '-C', srcDir, 'codebase-memory-mcp']);
  const dest = path.join(tmp, 'out');
  fs.mkdirSync(dest);
  extractArchive(archive, dest, false);
  const bin = path.join(dest, 'codebase-memory-mcp');
  assert.ok(fs.existsSync(bin));
  if (process.platform !== 'win32') {
    assert.ok((fs.statSync(bin).mode & 0o111) !== 0, 'binary should be executable');
  }
  fs.rmSync(tmp, { recursive: true, force: true });
});

// FIX-5: ensureBinary 缓存命中路径（不依赖真实网络）
test('ensureBinary returns {ok:true, downloaded:false} when binary already cached', async () => {
  const version = readPinVersion();
  const binPath = cacheBinPath(version);
  const binDir = path.dirname(binPath);
  const alreadyExisted = fs.existsSync(binPath);
  const dirExisted = fs.existsSync(binDir);

  if (!alreadyExisted) {
    // 创建占位文件模拟缓存命中；测后清理
    fs.mkdirSync(binDir, { recursive: true });
    fs.writeFileSync(binPath, '# placeholder');
  }

  try {
    const result = await ensureBinary();
    assert.equal(result.ok, true);
    assert.equal(result.downloaded, false);
    assert.equal(result.binPath, binPath);
  } finally {
    if (!alreadyExisted && fs.existsSync(binPath)) {
      // 只删除我们自己写的占位文件
      const content = fs.readFileSync(binPath, 'utf8');
      if (content === '# placeholder') fs.rmSync(binPath, { force: true });
    }
    // 清理测试新建的空目录，避免在 ~/.cache 留下残留
    if (!dirExisted) fs.rmSync(binDir, { recursive: true, force: true });
  }
});
