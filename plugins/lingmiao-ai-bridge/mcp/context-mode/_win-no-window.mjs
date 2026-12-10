// LingMiao patch: 强制隐藏子进程控制台窗口(仅 Windows)。
//
// 背景:context-mode 在启动、装依赖、执行用户代码(ctx_execute /
// ctx_batch_execute)时 spawn 大量子进程(bun、node、npm.cmd 等)。多处
// 未设 `windowsHide`,在 Windows 下每次都弹 conhost 黑窗,交互期间"一直弹"。
// 灵妙彩虹桥经 PTY 起 Claude Code,这些孙进程不受 PTY 约束,窗口直接可见。
//
// 实现要点(已实测,勿轻改):
//   - ESM `import{spawn as X}from"node:child_process"` 拿到的是只读快照绑定,
//     直接替换 `cp.spawn` 属性【不生效】(bundle 内部的别名不跟随)。
//   - 但所有异步族(spawn / exec / execFile)最终都调用
//     `ChildProcess.prototype.spawn(options)`。patch 这个原型方法可命中
//     bundle 内部任意 import 形式的调用 —— 这是唯一可靠的通用注入点。
//   - 同步族(spawnSync/execSync/execFileSync)走 internal binding,无通用
//     hook 点;它们是阻塞式短命令,不是"一直弹"的主力,明文文件里逐处补。
//
// 必须作为 start.mjs 的第一个 import,副作用早于 server.bundle.mjs 求值。

import cp from "node:child_process";

if (process.platform === "win32") {
  const proto = cp.ChildProcess && cp.ChildProcess.prototype;
  if (proto && typeof proto.spawn === "function" && !proto.__lmNoWindow) {
    const origSpawn = proto.spawn;
    proto.spawn = function (options) {
      // options 由 normalizeSpawnArguments 生成,恒为对象;防御性判空。
      if (options && typeof options === "object") {
        options.windowsHide = true;
      }
      return origSpawn.call(this, options);
    };
    proto.__lmNoWindow = true;
  }
}
