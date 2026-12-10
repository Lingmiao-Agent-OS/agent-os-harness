---
name: cnb-pr
description: 在 CNB 上创建、更新、检查和交付 Pull Request。包含 PR 上下文、差异、摘要、附件和提交前检查。
---

<!-- aib-cnb-runtime-start -->
> **AIB CNB Runtime**：使用 `${CLAUDE_PLUGIN_ROOT}/protocols/cnb-runtime.md`，优先调用官方 `cnb` CLI。缺少 CLI 时转入 `/aib:doctor` 安装流程。
<!-- aib-cnb-runtime-end -->

# CNB Pull Request

这是 CNB PR 的唯一用户入口。原 `cnb-api`、`cnb-pr-diff`、`cnb-pr-summary`、`cnb-upload-attachment`、`cnb-text-path-converter` 和提交前检查均作为本入口的内部模式，不再单独暴露。

## 模式

- `context`：只读取得 base..HEAD 的提交、差异统计、文件清单和验证材料。
- `create`：先生成标题和正文预览，再推送当前分支并创建 PR。
- `update`：更新已有 PR 的标题、正文、标签、评论或附件。
- `review-data`：读取 diff、CI、评论和构建日志，供 `dev-review` 或人工审查。
- `merge`：仅在用户明确要求且 PR 状态、权限和检查满足条件时执行。
- `commit-preflight`：检查工作树、分支保护和提交范围。常规提交交给 `dev-build` 或原生 Git。

## 推荐流程

```text
context → 组织 title/body → dry-run → 用户确认 → push/create → verify → evidence
```

首选命令来自官方 CLI，通过 `cnb --help`、`cnb pulls --help` 探索当前版本参数。现有 `scripts/cnb-pr.py` 只作为结构化 dry-run/API fallback，使用前必须确认它没有绕过凭证边界。

## 凭证和写操作

1. 凭证只来自 `cnb login`、宿主 Secret、`CNB_TOKEN` 或操作系统 credential helper。
2. 禁止从 Git remote 解析 token，禁止写入 `~/.netrc`、`~/.cursor/cnb.json`、日志、PR 正文或证据。
3. 创建、更新、推送、合并、评论和上传附件都要先展示作用域、目标仓库、分支和将写入的内容。
4. 默认不强制推送、不删除分支、不合并 PR。高风险动作需要单独确认。
5. 缺少凭证时转入 Doctor 或宿主登录，不在 Skill 内要求用户把 token 粘贴到对话。

## PR 正文

标题和正文由 Agent 根据 `context` 结果组织，不机械复制 commit 列表。正文至少说明背景、主要改动、影响和验证证据。不得写入 token、密钥或未经验证的通过结论。

## 辅助能力

- PR 差异、摘要、路径转换和附件上传作为本入口的按需内部参考。
- Issue、CI、制品和知识库等通用平台操作直接使用官方 `cnb` CLI。
- CNB 流水线和 NPC 配置转到 `cnb-setup` 的 `pipeline` 与 `npc` 模式。
- GitHub、GitLab 或其他远程仓库不使用本入口。
