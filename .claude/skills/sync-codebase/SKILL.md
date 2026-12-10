---
name: sync-codebase
description: 追踪 DeusData/codebase-memory-mcp 上游 release，bump 仓库 pin 版本号（hooks/cmm/version.json）并提示核对当前 Codebase Memory Provider 清单。当需要升级 codebase-memory-mcp、同步最新版本时使用此技能。
---

# 同步 codebase-memory-mcp 版本（aib 体系）

codebase-memory-mcp 是单个静态 C 二进制（GitHub release 分发），aib 不 vendor 二进制、不同步源码——本技能只追上游版本号。

## 使用方式

```bash
bash <SKILL_DIR>/scripts/sync.sh            # 检查上游 latest，有新版则 bump version.json
bash <SKILL_DIR>/scripts/sync.sh --check-only  # 只报告不写
bash <SKILL_DIR>/scripts/sync.sh --force       # 忽略 .sync-hash 强制写当前 latest
```

## 同步规则

- 查 GitHub `releases/latest` 拿最新 tag（去掉前缀 v）。
- 与 `hooks/cmm/version.json` 的 pin 版本对比；相同则提示"已是最新"。
- 有新版：更新 version.json、写 .sync-hash、提示开发者「下次会话由 hooks/cmm/launch.mjs 通过 lib.mjs.ensureBinary() 按 pin 兜底下载新版二进制；如上游工具集有变化，手动核对 `config/aib-components.json` 与 Codebase Memory Provider 清单」。
- 本技能**不自动改提示词**（工具清单变动属低频人工核对项），仅给出提示。

## 相关文件

- `plugins/lingmiao-ai-bridge/hooks/cmm/version.json` — pin 版本（本技能唯一写入点）
- `plugins/lingmiao-ai-bridge/hooks/cmm/launch.mjs` 与 `lib.mjs` — 按 pin 兜底下载二进制
- `.sync-hash` — 上次同步的上游 tag
