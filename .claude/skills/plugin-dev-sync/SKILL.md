---
name: plugin-dev-sync
description: 将灵妙 Agent Harness 仓库中的 AIB 原生插件源码同步到本机 cache，用于开发调试时免发布更新。
---

# 开发调试同步

将 `plugins/lingmiao-ai-bridge/` 的活动源码同步到 `~/.claude/plugins/cache/lingmiaoai/aib/{version}/`。

## 使用方式

先运行 `--dry-run` 检查目标版本及会写入、删除的路径。确认范围后，去掉 `--dry-run` 执行同步：

```bash
bash .claude/skills/plugin-dev-sync/scripts/dev-sync.sh --dry-run
bash .claude/skills/plugin-dev-sync/scripts/dev-sync.sh
```

调用 `/plugin-dev-sync` 时，从技能根目录解析 `scripts/dev-sync.sh`。如果预览显示会删除实际缓存中的文件或目录，先确认这些路径再执行。同步后重启 Claude Code，或在当前会话中运行 `/reload-plugins` 重新加载。

## 同步边界

- 在 Git 工作区中同步受跟踪文件和未被 Git 忽略的新文件的**当前内容**，包括未提交的修改。不复制 Git 忽略的本地文件和空目录。对于 `git archive` 等非 Git 导出，使用干净的源码目录。
- 根据活动源码的 `plugin.json` 选择**同版本**缓存。`rsync --delete` 清理目标版本中已不在活动源码里的文件，归档不会进入缓存。不会修改安装记录、其他版本缓存或 `settings.json`。
- 保留目标文件已有的权限。宿主维护的 `.in_use`、`node_modules`、`.DS_Store`、`__pycache__`、`*.pyc` 和 `*.log` 不从源码同步；目标缓存中的这类文件保留，已退役的根级 `archive/` 除外。

## 前提条件

- 本机已有与源码版本匹配的 aib 缓存目录。源码升级到新版本时，先通过正常流程安装或升级。
- 系统已安装 `jq` 和 `rsync`；Git 工作区中需要 `git`。
