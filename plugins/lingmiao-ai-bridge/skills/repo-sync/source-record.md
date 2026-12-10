# `repo-sync` 来源记录

## 来源与许可

- **来源仓库**：灵妙 Agent Harness（`lingmiao-marketplace`），第一方项目级 Skill，无外部上游运行时。
- **读取日期**：2026-11-22。
- **版本**：基于 `63f7bd00a83c8d3d3b6feabb6d3f8cd6f1c3f81d` 的未提交、未发版工作区原型。下表 blob 由 `git hash-object` 计算，标识实际读取的内容，不是该 commit 中已跟踪的文件。
- **许可**：仓库 README 声明 MIT；在仓库根目录、原 Skill 目录及插件根目录未见独立的 LICENSE、COPYING 或 NOTICE 文件。不借用插件内其他 Provider 的许可证文本，也不引入第三方源码。

| 文件 | 工作区 Git blob | 读取内容 |
|---|---|---|
| `.claude/skills/repo-sync/SKILL.md` | `5f964696ec6972aa0144e129cda96c1f9c7801bb` | 远端发现、PR 清点和审批、主干快进及失败处理。 |
| `.claude/skills/repo-sync/repo-sync.mjs` | `2c838386bb52601d190d7288a4511895f245774d` | URL 与仓库识别、Git 历史检查、计划绑定、限定 ref 的更新与核验。 |
| `tests/aib-core/repo-sync.test.mjs` | `04fae08cd29dfdf1c4d537650e9e33e1c391b0c8` | 双向快进、分叉、过期计划、生产别名、多候选、凭证 URL 和本地文件保护。 |

## 能力处置

| 处置 | 内容 |
|---|---|
| `absorbed` | 保留动态远端识别、生产别名排除、两端 PR 清点、合并与推送分别确认、仅快进 `main` 并核对三方 SHA。 |
| `adapted` | 作为插件自带 `/aib:repo-sync` 仅手动调用，不进入默认路由或 Hook。驱动从 Skill 目录加载，以调用者的工作区为目标；修复链接目录下 CLI 入口识别。没有结构化问答工具时，写操作仍须经用户明确确认。GitHub 合并锁定用户确认的 head；CNB 尚无经验证的服务端 head 条件，此 Skill 只读核验，由用户在 CNB 手动合并。 |
| `retired` | 插件不依赖项目级 `/repo-sync` 入口、固定目录或固定仓库地址。预览不改本地 `main`，但会刷新跟踪引用，不把它当成完全无本地写入。 |

按 ADR-0005 H21/H22，在隔离工作区核对第一方来源并适配 Skill，由集成测试验证迁入的驱动。回归见 `tests/aib-core/repo-sync.test.mjs`，使用临时 Git 仓库，不合并真实平台 PR 或推送真实远端。
