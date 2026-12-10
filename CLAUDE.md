# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

灵妙 Agent Harness（仓库为 `lingmiao-marketplace`）通过 AIB（`aib`，内部代号为彩虹桥）统一提供从创意到上线的智能体研发工具支持。

## 命名边界

| 类别 | 约定 |
|---|---|
| 对外产品名称 | 灵妙 Agent Harness |
| 内部代号 | 彩虹桥 |
| 技术缩写与插件命名空间 | AIB / `aib` |
| Git 仓库名称 | `lingmiao-marketplace`，保持不变 |


## AIB 仓库的规范权威

- 架构及优化决策：先阅读 `docs/decisions/README.md`，再阅读 `0000-harness-optimization-roadmap.md` 和对应 ADR。当前 ADR-0005、ADR-0006 与 `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` 是原生架构实施依据。
- `docs/decisions` 是决策来源，代码、测试和真实宿主结果是实施证据。不要把“方案已写完”当成“已经部署/验收”。
- OpenSpec 是可选的规格与变更工具，只有任务明确选择它时才读取对应资料或运行命令。它不是本仓库的全局规划与流程权威。
- 遵循 ADR-0003 的风险分级，安全、不可逆和权限边界保持阻断，低风险任务无需强制上游流程接力。
- 修改 Hook、Doctor、路由或宿主适配时运行 `node scripts/validate-aib-core.mjs`、`node --test tests/aib-core/core.test.mjs` 和对应 Node 语法检查，并在适用宿主上验证真实事件 payload 和输出语义。
- 旧 workflow、旧三体系接力和旧同步器不属于当前默认入口。可选组件通过 `/aib:doctor` 管理，AIB 原生 Skill 的上游来源必须记录版本、许可证、读取日期和 absorbed/adapted/retired 对照。

## 文件与状态边界

- Plane / Agent-OS 管正式项目、Feature、Bug 和 Task 状态。
- AIB 管本地 checkpoint、项目上下文引用、Git commit 和 evidence。
- 用户规则、项目规则、Feature Spec、Bug Record、Task DAG、原型基线和 CURRENT_STATE.md 不由 Hook 静默覆盖。
- 项目过程文件位置和 Git 策略以 `plugins/lingmiao-ai-bridge/protocols/runtime-storage.md` 及 ADR-0009 为准。统一使用共享项目根解析器，`.aib-runtime/` 与 App 的 `.lingmiao/` 不入 Git；正式设计和交付依据继续版本化。
