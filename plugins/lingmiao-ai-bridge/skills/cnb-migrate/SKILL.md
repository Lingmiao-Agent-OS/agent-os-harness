---
name: cnb-migrate
description: 将现有 Git 项目安全迁移到 CNB，配置远程仓库、凭证和首个提交。仅在用户明确要求迁移到 CNB 或切换 CNB origin 时使用。
context: fork
---

<!-- aib-cnb-runtime-start -->
> **AIB CNB Runtime**：使用 `${CLAUDE_PLUGIN_ROOT}/protocols/cnb-runtime.md`，检查官方 `cnb` CLI、Node LTS、凭证和目标 CNB remote。缺少 CLI 时转入 `/aib:doctor` 安装流程。
<!-- aib-cnb-runtime-end -->

# CNB 项目迁移

本入口吸收原 `git-to-cnb` 和迁移前提交准备能力。它只负责迁移，不负责创建 PR。所有会改变远程、凭证、分支或提交历史的动作都必须先展示计划并单独确认。

## 模式

- `inspect`：只读检查当前仓库、目标 CNB URL、未提交改动、分支、远程和凭证可用性。
- `plan`：生成 source、target、remote 变化、分支策略和提交策略。
- `apply`：用户确认后写入 remote、配置 Git identity，并按确认的策略推送。
- `commit`：仅在迁移前需要整理本地改动时，生成 Conventional Commit 候选并由用户确认后提交。

## 安全边界

1. 不把 token 写入 Git remote、`~/.cursor/cnb.json`、日志、Skill、交接文档或证据。
2. 优先使用 `cnb login`、操作系统 credential helper 或宿主 Secret。令牌只从环境变量、凭证管理器或安全注入取得。
3. 默认不执行 `--force`、改写历史、删除远程或覆盖已有 CNB 仓库。需要这些动作时单独说明影响并二次确认。
4. 迁移前展示 source/target、目标仓库是否已存在、未提交文件、当前分支、推送分支和是否保留 upstream。
5. 先做连通性和权限检查，再写入配置。失败时保留原 remote 和工作树状态。
6. 不假设 CNB 组织、仓库路径、默认分支或 token 权限。缺失信息只询问必要问题。

## 推荐执行顺序

```text
inspect → plan → 用户确认 → 配置凭证/remote → 可选提交 → 推送 → 验证 → evidence
```

迁移成功后验证 `git remote -v`、目标分支、CNB 仓库访问和最近提交。PR 创建请转到 `cnb-pr`。
