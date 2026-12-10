# CNB Runtime Contract

CNB 是 AIB 的内置代码平台能力。CNB 技能随插件分发，CNB CLI 由环境负责安装和升级。

## Runtime preflight

调用任意 cnb-* 技能前，先检查：

1. `cnb --version` 是否可执行。
2. Node.js 是否为 LTS 版本。
3. 当前仓库 `origin` 是否为 `cnb.cool`，跨平台操作必须明确目标仓库。
4. CNB API 凭证是否通过环境密钥、凭证管理器或宿主安全注入提供。
5. `cnb` 命令是否能访问当前 CNB API endpoint。

## Missing CLI

缺少 `cnb` 时：

- 本地环境转入 `/aib:doctor` 的 CNB CLI 安装动作。
- Doctor 先展示安装来源、命令、版本和作用域。用户确认后执行官方安装。
- 官方安装命令为 `npm install -g @cnbcool/cnb-cli`。不得把二进制或访问令牌提交到仓库。
- Codex Cloud 环境在 published environment setup 阶段自动执行安装，并在任务开始前验证版本。
- 安装完成后重新运行版本、认证、endpoint 和仓库 remote 检查。

技能不得在每次调用时静默安装，也不得在缺少 CLI 时默认改用手写 curl。只有 CLI 已确认不覆盖的接口，才使用技能内置的 API fallback。

## Command ownership

- 官方 `cnb` CLI 负责平台 OpenAPI、仓库、Issue、PR、流水线、制品和知识库操作。
- `cnb-migrate` 负责迁移计划、凭证边界、remote 配置和首个提交准备。
- `cnb-pr` 负责 PR 创建、更新、差异、摘要、附件和 Review 数据，优先使用官方 CLI。
- `cnb-setup` 负责 `.cnb.yml`、Docker 构建、插件、Runner、NPC 配置、搜索、探测和召唤，内部按模式区分这些能力。
- `cnb-api`、`cnb-docs`、`cnb-plugin-search` 和知识库不再是独立入口，按需作为 CLI/reference 或 Doctor 可选集成。TAPD 不属于 AIB CNB 运行时。若用户明确需要，由 Doctor 管理官方组件的安装和卸载，不复制 TAPD Skill。
- CNB 官方 Skills 的同步来源、版本、许可证和适配差异由同步记录维护。

## Credentials

凭证只能来自 CNB_TOKEN 等环境密钥、宿主凭证管理器或云端 Secret。禁止把 token 写入 Git remote、Skill、日志、交接文档或证据产物。

## Optional remote Review executor

dev-review may delegate an immutable candidate to an explicitly authorized
private CNB Review Runner, not a candidate-controlled pipeline. See
providers/ocr/cnb-runner/README.md. Use existing CLI preflight and discover
actual build/inspection/cancellation commands from installed help; the
documented POST /{repo}/-/build/start fallback is explicit and single-attempt.
Collect only by immutable private OCI digest and verify request, runner,
build/pipeline, result and candidate before use. CNB status and artifact
receipts are observations, never a Review verdict or task state.
No new service, watcher, hook or cnb-* skill. Target-environment credentials,
private runner deployment, CLI inspect/cancel and model acceptance must be
verified separately.

Review Runner provisioning is owned by the optional Doctor component
review-runner (read-only discovery/plan; host Agent + cnb-setup execute
explicitly authorized changes). Default CNB cloud workers need no owned
machine. The checked local private host policy and read-only repository
probe do not certify real Docker, model, secret or OCI acceptance.
