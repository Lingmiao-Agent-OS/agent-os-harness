---
name: bump-release
description: 发布灵妙 Agent Harness 新版本（仅用户显式调用，不自动触发）。提升版本号（patch<99 递增，==99 进位 minor）→ 更新 CHANGELOG → commit → push origin+github；带 --deploy 时追加推送 deploy 生产仓库并向钉钉群推送发版通知（与灵妙桌面版共用同一机器人）。发版为敏感操作，须由用户主动发起。
disable-model-invocation: true
---

# 灵妙 Agent Harness 发版技能

一条龙发版：`bump（版本号 + CHANGELOG 骨架）→ Claude 填分类摘要 → commit → push（origin+github）→ [生产]push deploy + 钉钉通知`。

驱动脚本：`release.mjs`（Node，零第三方依赖）。**所有有副作用的命令默认 dry-run，加 `--execute` 才真跑。**

## 版本方案

读 `plugins/lingmiao-ai-bridge/.claude-plugin/plugin.json` 的 `version`：
- `patch < 99`：patch + 1（如 2.4.33 → 2.4.34）
- `patch == 99`：minor + 1，patch 归零（如 2.4.99 → 2.5.0）

## 前置条件

```bash
node --version   # 需 v18+（用到内置 fetch）
```

钉钉密钥：复制 `.env.example` 为 `.env`，填 `DINGTALK_WEBHOOK`（`.env` 已被 `.gitignore` 忽略）。机器人开了「加签」再填 `DINGTALK_SECRET`。aib 与灵妙桌面版共用同一机器人，`.env` 可直接从 nezha 项目复制。

## CHANGELOG 策略（关键）

`bump` 只在 CHANGELOG 顶部写**骨架**（`## [版本] - 日期` + 空 `### Changed` + 占位符）。**分类摘要由 Claude 读 `git diff` 后填入**——脚本不生成流水账，保留人话质量。占位符没被替换时 `notify` 会拒发。

## 用法（agent 主路径）

先看要发哪个版本（只读，安全）：

```bash
node .claude/skills/bump-release/release.mjs plan
```

分步执行（推荐，每步可核对）：

```bash
# 1. 写版本号 + CHANGELOG 骨架段落
node .claude/skills/bump-release/release.mjs bump 2.4.34 --execute

# 2. 【Claude】读 git diff，把中文分类摘要（Added/Changed/Fixed）填进 CHANGELOG
#    的 ### Changed 段，替换占位符

# 2'. 【Claude · 仅生产发布必做】在 <SKILL_DIR>/release-notes.md 顶部插入本版对客段落
#     标题格式必须是 `## 灵妙 Agent Harness vX.Y.Z`（notify 靠这个正则定位）
#     漏做的后果：notify 取到的是上一次的旧文案，标题版本号却是新的 —— 群里收到错内容
#     自检：node -e '读 release-notes.md 跑 notify 的正则，确认提取到的版本号 == 本版'

# 3. 提交（缺省消息 release: v2.4.34）
node .claude/skills/bump-release/release.mjs commit 2.4.34 --execute

# 4. 推送到 origin + github（日常发布，不推钉钉）
node .claude/skills/bump-release/release.mjs push --execute

# 4'. 生产发布：追加推 deploy 并推钉钉通知
node .claude/skills/bump-release/release.mjs push --deploy --execute
node .claude/skills/bump-release/release.mjs notify 2.4.34 --execute
```

一键（bump → commit → push，`--deploy` 时再 notify）：

```bash
# 日常发布（不推钉钉）
node .claude/skills/bump-release/release.mjs all 2.4.34 --execute

# 生产发布（推 deploy + 钉钉）——注意：需先在 bump 后让 Claude 填好 CHANGELOG
node .claude/skills/bump-release/release.mjs all 2.4.34 --deploy --execute
```

> `all` 里 `bump` 后紧接 commit，中间的「Claude 填 CHANGELOG」这一步 all 无法自动完成。**生产发布建议分步**：先单独 `bump`，让 Claude 填好摘要，再 `all` 的其余步骤或逐步执行。dry-run 版 `all`（不加 `--execute`）可预览各步。

## 命令速查

| 命令 | 职责 | 钉钉 |
|------|------|------|
| `plan` | 计算下一版本号（只读） | — |
| `bump <版本>` | 写 plugin.json + CHANGELOG 骨架 | — |
| `commit [消息]` | git add -A + commit | — |
| `push [--deploy]` | 推 origin+github；`--deploy` 追加 deploy | — |
| `notify [版本]` | 读 `release-notes.md` 顶部段发钉钉（缺失回退 CHANGELOG） | ✅ |
| `all <版本> [--deploy]` | bump→commit→push（--deploy 再 notify） | 仅 --deploy |

## 关键机制

- **git 远程**：`origin`(cnb.cool/lingmiaoai.com/CC) + `github`(github.com/ripotala2024)，`--deploy` 追加 `deploy`(cnb.cool/lingmiaoai 生产)。远程不存在自动跳过。
- **钉钉**：自定义机器人 markdown 消息。加签模式用 `HMAC-SHA256(timestamp\nsecret)` base64 拼到 URL。正文优先取 `release-notes.md`（**对客文案**，只写用户可感知的功能/修复，不含 sync-*/bump/hook/guard 等内部工具链条目）顶部版本段；`release-notes.md` 缺失时才回退 CHANGELOG。**对客说明与内部 CHANGELOG 分离维护**：CHANGELOG 记全量技术变更，release-notes 记对外亮点。
- **仅生产推送**：钉钉只在 `--deploy` 或显式 `notify` 时发送，日常 patch 发布不打扰群。

## Gotchas / Troubleshooting

- **CHANGELOG 未填写**（notify 拒发）：`bump` 后 CHANGELOG 顶部是占位符，需 Claude 读 git diff 填 `### Changed` 分类摘要，替换占位符后才能 notify。
- 钉钉 `{"errcode":300005}` token 不存在：`.env` 的 `DINGTALK_WEBHOOK` access_token 无效或占位符没换。
- 钉钉 `310000 sign not match`：机器人开了加签但 `DINGTALK_SECRET` 没填或填错。
- 钉钉 `310000 ip 不在白名单`：机器人安全设置是「IP 白名单」模式，需把本机出口公网 IP（`curl -s https://api.ipify.org`）加进白名单；IP 不固定建议改「加签」模式配 `DINGTALK_SECRET`。
- `.env` 泄漏风险：`.env` 已被根 `.gitignore` 忽略，`git status` 不应出现它；只提交 `.env.example`。

<!-- AIB_GITBASH_GUARD_NA -->
> **[aib · 跨平台]** 本 skill 入口为 Node 脚本（`release.mjs`），Windows/macOS/Linux 通用，无 bash 依赖。
