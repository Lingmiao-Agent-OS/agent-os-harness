#!/usr/bin/env node
// MCP launcher：定位 pin 版本 codebase-memory-mcp 二进制并 stdio 透传 exec。
// 二进制缺失则同步触发一次下载兜底（hook 没跑/失败的情况）。
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { ensureBinary, cacheBinPath, readPinVersion, log } from './lib.mjs';

(async () => {
  const version = readPinVersion();
  let binPath = cacheBinPath(version);
  if (!fs.existsSync(binPath)) {
    log('launch: 二进制缺失，同步触发下载兜底');
    const r = await ensureBinary();
    if (!r.ok) {
      process.stderr.write('codebase-memory-mcp 二进制不可用（下载失败，见 aib-ensure-binary.log）\n');
      process.exit(1);
    }
    binPath = r.binPath;
  }
  const child = spawn(binPath, [], { stdio: 'inherit' });
  child.on('exit', (code, signal) => {
    if (signal) {
      process.stderr.write(`codebase-memory-mcp 被信号终止：${signal}\n`);
      process.exit(1);
    }
    process.exit(code ?? 0);
  });
  child.on('error', (e) => {
    log(`launch: spawn 失败 ${e.message}`);
    process.stderr.write(`codebase-memory-mcp 启动失败：${e.message}\n`);
    process.exit(1);
  });
})().catch((e) => {
  process.stderr.write(`codebase-memory-mcp launcher 异常：${e.message}\n`);
  process.exit(1);
});
