# context refresh

**Load trigger:** Read before context setup/adopt/refresh/record/audit or Graphify analysis.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### Context：按需建立与增量刷新

- 内部操作 setup/adopt/refresh/record/audit，不新增路由。首先读取 P0、项目现有约定和权威路径；对简单任务按需选择，不每次全仓扫描。缺失时 Agent 自动提出最小上下文，正式文件的确认边界不变。
- 复用 `.aib-runtime/project-context.json`（只保存来源指纹、worktree 和 scope，不保存正文）。运行 `node <plugin-root>/skills/dev-doc/scripts/validate-project-context.mjs inspect --scope <module>`。输出 missing/current/partial_stale/stale/unknown 及 selectedRefs/refreshScopes。旧 v1、非 Git、失败或基线改写不得假称 current。
- 初始建立/刷新时 Agent 阅读真正的变更范围及旧规则处置 ledger；准备 JSON 请求（contextRef、contextPath、implementationState、knowledgeState、sourceRefs 数组，每项 path/kind=core|module/scope；watchScopes 数组，每项 path/scope）。contextPath 必须是正式上下文自身 core 引用，核心政策/ADR 必须纳入 core；模块及相关目录显式列入 watchScopes。调用 `validate-project-context.mjs snapshot --file <request.json>` 得到实际来源、文件名 inventory 和 dirty 指纹；仅在完整阅读与验证后写入既有 runtime 索引，先确认该目录实际忽略并保护其他会话变更；不把 snapshot PASS 当语义验证。命令只读 stdout，不改正式文件；索引写入由 Agent 原子更新。
- L0 约 1000–2000 token 软预算，不截断规则；L1 当前 Feature/Bug/模块；L2 通过 Codebase Memory、Context Mode、Octop 按需查询；L3 仅复杂棕地深研。scope 外不承诺覆盖。Git staged/unstaged/new、rename/delete、分支/worktree 变化均重查相关范围。Provider 返回部分/过时/不可用时回源，不把检索结果当权威。
- Graphify：`doctor.mjs --component=graphify --check --json`，确有复杂分析需要且用户授权后 `--component=graphify --analyze --confirm --json`。仅干净 Git 源、实际忽略 runtime、固定版 local code-only/no-cluster；记录实际 graphPath/graphDigest/sourceCommit。语义图谱、模型成本和对外资料传输须单独授权。无默认安装、watch、Hook 或全局 graph。
