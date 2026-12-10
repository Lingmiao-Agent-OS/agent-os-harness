---
name: cnb-setup
description: 创建和诊断 CNB 自动化能力，包含流水线、Docker、Runner 和 NPC 配置。
disable-model-invocation: true
---

<!-- aib-cnb-runtime-start -->
> **AIB CNB Runtime**：使用 `${CLAUDE_PLUGIN_ROOT}/protocols/cnb-runtime.md`，先检查官方 `cnb` CLI、Node LTS、凭证和当前 CNB remote。缺少 CLI 时转入 `/aib:doctor` 安装流程。
<!-- aib-cnb-runtime-end -->

# CNB 自动化配置

这是 CNB 自动化能力的唯一用户入口。内部按模式处理流水线和 NPC，不再暴露 `cnb-pipeline`、`cnb-npc` 或 TAPD 能力。TAPD 不属于 AIB 默认运行时。

## 模式

- `pipeline`：创建、修改、校验和诊断 `.cnb.yml`、触发规则、插件和构建。
- `docker`：配置 Docker 构建、推送、制品查询和 tag 触发。
- `runner`：检查自托管 Runner 的平台、标签、Docker 能力、网络和调度。
- `npc`：配置、检查、搜索、探测和召唤 CNB NPC。
- `full`：先完成流水线计划，再按用户确认联动 NPC。
- `verify`：执行静态校验、只读探测并保存配置和构建证据。

## 推荐流程

```text
plan → 生成/修改 → validator/lint → dry-run → 用户确认 → trigger/setup → verify → evidence
```

每次修改 `.cnb.yml`、Docker 构建配置或 NPC 配置前，先展示文件、字段、触发条件、角色、模型、密钥引用和影响范围。用户确认后才写入、触发构建、推送镜像或召唤 NPC。

## CLI 与内部驱动

- 仓库、构建、流水线、制品、插件和知识库操作优先使用官方 `cnb` CLI。
- `validator/` 负责 `.cnb.yml` 的本地语法和语义检查。
- `internal/docker-driver.mjs` 负责 Docker 预检、触发、状态和制品查询的结构化兼容能力。
- `driver.mjs` 和 `internal/` 负责 NPC 的 lint、plan、setup、probe、fields、search 和 summon。
- 低频资料通过内部 reference 或 Doctor 可选集成提供，不注册独立 Skill。

## 安全边界

1. 不把 CNB token、API key 或 Secret 写入仓库、日志、PR 正文、证据或 NPC 配置。
2. 搜索和探测默认只读，不自动写配置、不自动召唤。
3. 不默认强制推送、删除资源、触发生产构建或修改 Runner。
4. 流水线与 NPC 可以在 `full` 模式串联，但各自配置和验证结果分别记录。
5. 修复构建失败后保存证据并结束，不在 Skill 内无限轮询 CI。
