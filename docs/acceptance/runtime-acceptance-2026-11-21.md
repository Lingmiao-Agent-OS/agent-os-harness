# 运行时与 Provider 验收记录（2026-11-21）

本记录区分仓库 fixture、当前执行环境和真实宿主或部署服务。结果只使用 `PASS`、`FAIL`、`SKIPPED`、`NOT_RUN`、`BLOCKED`。

| 范围 | verificationStatus | 证据与边界 |
| --- | --- | --- |
| AIB validator | PASS | `node scripts/validate-aib-core.mjs`，6 个核心 Hook command、16 个 route、20 个 Skill、3 个 command |
| Node 回归（Context Mode 集成已启用） | PASS | `AIB_CONTEXT_MODE_INTEGRATION=1 node --test tests/aib-core/*.test.mjs`，96 项中 95 PASS、0 FAIL、1 SKIPPED |
| rsync 同步 fixture | SKIPPED | 当前环境没有 `rsync`，对应测试显式跳过。CI 环境安装后再执行 |
| CNB consolidated Skills | PASS | 从历史提交链 `909c968 → 30cf257 → d699d9b → 98a0c8f` 恢复三个 consolidated 入口和 `cnb-runtime`；`tests/aib-core/cnb-setup.test.mjs` 的 setup/lint、Node 语法和 Python 语法检查通过，未调用真实 CNB API |
| CNB CLI 当前环境 | BLOCKED | `node scripts/doctor.mjs --component=cnb-cli --check --json` 返回 BLOCKED，修复命令为 `npm install -g @cnbcool/cnb-cli`。未使用 curl/API fallback |
| Playwright 迁移与阻断逻辑 | PASS | Doctor/browser tests 覆盖 managed macOS/Linux/container、CDP、Electron、显式安装和缺失阻断 |
| Playwright 当前环境 | BLOCKED | `node scripts/doctor.mjs --component=browser --check --json` 返回 BLOCKED，未静默下载浏览器 |
| Context Mode | PASS | 固定依赖显式安装，SQLite/FTS5、MCP initialize/tools/list、索引、检索、持久化和退出通过 |
| image-mcp 生产服务 | NOT_RUN | JSON/SSE、认证失败和协议失败仅用隔离 HTTP fixture 验证，未使用生产凭据 |
| OCR Review Provider | PASS | 固定官方 release 的 SHA-256、私有安装和 delegation fixture 通过，不代表用户项目实机 Review |
| Octop Memory 客户端 fixture | PASS | capture retry/idempotency、recall/save/get、模型候选、项目隔离、脱敏和 history import 通过 |
| Octop Memory 部署服务联调 | NOT_RUN | 未连接 Agent-OS 部署服务，真实 capture、recall、save、history import 和服务端模型提炼待执行 |
| Claude Code 宿主 | NOT_RUN | 当前环境没有 `claude` 可执行文件 |
| Codex 插件分发生命周期 | PASS | 临时 `CODEX_HOME` 下 marketplace add/list、plugin install/remove/reinstall 通过 |
| Codex 原生 Hook/MCP/路由交付链 | NOT_RUN | 需要真实 Codex 会话。fixture 不替代宿主 E2E |
| Cursor 宿主 | NOT_RUN | 当前环境没有 Cursor CLI/桌面宿主 |

缺失的 CNB CLI 或 Playwright 浏览器必须先按 Doctor 返回的命令修复，再重新运行对应检查。运行时不隐式下载浏览器或写入凭据。
