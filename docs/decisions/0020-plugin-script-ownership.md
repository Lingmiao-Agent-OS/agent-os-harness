# 0020：插件脚本归属与公共契约分层

| 属性 | 内容 |
|---|---|
| 状态 | 已批准，候选实现待 PR CI 与合并 |
| 日期 | 2026-11-27 |
| 关联 | ADR-0005、0006、0009、0011、0018、0019 |
| 适用范围 | lingmiao-ai-bridge 安装包内部源码与契约路径 |

## 背景

长期迭代后，插件级 scripts/ 同时存放宿主维护命令、技能私有工具、共享校验器和 Provider 实现，职责边界不清。13 个 dev-* 的 runtimeContracts 大多指向此目录，而 artifact-* 已将专用实现封装在各自技能内。用户批准按能力归属整理，保持既有运行语义。

## 决策

1. 技能私有脚本、模板、私有 Schema 和渲染器放在 skills/<skill>/ 内；新私有脚本使用 scripts/，已有 artifact-* runtime/、CNB 内部目录及上游布局不因形式统一而重命名。
2. 跨技能的唯一正式契约、校验器和 Schema 放在 contracts/<domain>/。校验器与 Schema 一起维护。共用 Schema 关键字校验放 contracts/lib/；不得为了复用基础函数加载具体业务契约。
3. OCR、CNB Review Runner、Graphify、Browser 的实现归 providers/<provider>/。Doctor 继续拥有安装、升级、确认、诊断与恢复的统一入口，Provider 不反向拥有全局流程。
4. 插件级 scripts/ 仅保留稳定公共入口 doctor.mjs、handoff.mjs、bootstrap-browser.mjs、validate-upstream-capabilities.mjs；scripts/lib/ 保留宿主维护及跨领域基础模块。新的领域执行脚本不得默认堆到公共根目录。
5. 从 Doc 提取 Git 字节、worktree 标识和变更枚举到共享 project-git.mjs；提取 Delivery/Verify 相同的 canonical digest 实现，保留原模块导出；从 Review 提取通用 Schema 校验，Review 的默认 Schema API 保持兼容。Graphify 不再导入 Doc。
6. config/aib-routes.json、aib-contracts.json 及既有能力注册表仍是唯一活动注册信息；同步 Skill、来源记录、协议、CI、安装验证、测试和 CNB 镜像中的路径。不建立第二套运行时、状态或重复校验器。
7. 本轮只迁移内部实现路径，Schema 原始字节、字段、版本、现有语义与 CLI 参数保持不变。上述公共入口和宿主 manifest、MCP 注册保持稳定。历史决策及历史验收证据不重写；旧内部路径不再提供大量无实际外部契约的兼容包装，保存过的内部脚本命令可按下表迁移。历史 schemas/spec-no-tasks/ 模板及既有上游目录本轮不迁移。
8. ADR-0011 项目正式文档治理和 .aib-runtime/ 运行目录保持不变；本 ADR 仅规范 Harness 自身源码。不得修改用户项目目录、用户宿主配置、实际 Provider 或生产环境。

## 内部路径迁移清单

路径均相对于 plugins/lingmiao-ai-bridge/。

| 原路径 | 新路径 |
|---|---|
| `scripts/discovery-run.mjs` | `skills/dev-discover/scripts/discovery-run.mjs` |
| `scripts/validate-blueprint.mjs` | `skills/dev-blueprint/scripts/validate-blueprint.mjs` |
| `scripts/validate-blueprint-contract.mjs` | `skills/dev-blueprint/scripts/validate-blueprint-contract.mjs` |
| `scripts/validate-blueprint-set.mjs` | `skills/dev-blueprint/scripts/validate-blueprint-set.mjs` |
| `scripts/validate-mvp-contract.mjs` | `skills/dev-mvp/scripts/validate-mvp-contract.mjs` |
| `scripts/prototype-audit.mjs` | `skills/dev-prototype/scripts/prototype-audit.mjs` |
| `scripts/validate-project-context.mjs` | `skills/dev-doc/scripts/validate-project-context.mjs` |
| `scripts/validate-doc-impact.mjs` | `skills/dev-doc/scripts/validate-doc-impact.mjs` |
| `scripts/artifact-diag-visual.mjs` | `skills/artifact-diag/runtime/artifact-diag-visual.mjs` |
| `scripts/validate-feature.mjs` | `contracts/feature/validate-feature.mjs` |
| `scripts/validate-feature-set.mjs` | `contracts/feature/validate-feature-set.mjs` |
| `scripts/validate-task-dag.mjs` | `contracts/task/validate-task-dag.mjs` |
| `scripts/validate-evidence.mjs` | `contracts/evidence/validate-evidence.mjs` |
| `scripts/review-contract.mjs` | `contracts/review/review-contract.mjs` |
| `scripts/validate-review.mjs` | `contracts/review/validate-review.mjs` |
| `scripts/delivery-contract.mjs` | `contracts/delivery/delivery-contract.mjs` |
| `scripts/validate-delivery.mjs` | `contracts/delivery/validate-delivery.mjs` |
| `scripts/debug-contract.mjs` | `contracts/bug/debug-contract.mjs` |
| `scripts/validate-bug-record.mjs` | `contracts/bug/validate-bug-record.mjs` |
| `scripts/verify-contract.mjs` | `contracts/verification/verify-contract.mjs` |
| `scripts/doc-contract.mjs` | `contracts/documents/doc-contract.mjs` |
| `scripts/validate-prototype.mjs` | `contracts/ui/validate-prototype.mjs` |
| `scripts/validate-ui-fidelity.mjs` | `contracts/ui/validate-ui-fidelity.mjs` |
| `scripts/prototype-replay.mjs` | `contracts/ui/prototype-replay.mjs` |
| `scripts/ocr-native.mjs` | `providers/ocr/ocr-native.mjs` |
| `scripts/review-provider.mjs` | `providers/ocr/review-provider.mjs` |
| `scripts/cnb-review.mjs` | `providers/ocr/cnb-runner/cnb-review.mjs` |
| `scripts/lib/ocr-installer.mjs` | `providers/ocr/ocr-installer.mjs` |
| `scripts/lib/review-runner-setup.mjs` | `providers/ocr/cnb-runner/review-runner-setup.mjs` |
| `scripts/lib/graphify.mjs` | `providers/graphify/graphify.mjs` |
| `scripts/lib/browser.mjs` | `providers/browser/browser.mjs` |
| `schemas/blueprint-set.schema.json` | `skills/dev-blueprint/schemas/blueprint-set.schema.json` |
| `schemas/mvp-contract.schema.json` | `skills/dev-mvp/schemas/mvp-contract.schema.json` |
| `schemas/feature.schema.json` | `contracts/feature/feature.schema.json` |
| `schemas/task-dag.schema.json` | `contracts/task/task-dag.schema.json` |
| `schemas/evidence.schema.json` | `contracts/evidence/evidence.schema.json` |
| `schemas/review-record.schema.json` | `contracts/review/review-record.schema.json` |
| `schemas/delivery-record.schema.json` | `contracts/delivery/delivery-record.schema.json` |
| `schemas/bug-record.schema.json` | `contracts/bug/bug-record.schema.json` |
| `schemas/doc-audit.schema.json` | `contracts/documents/doc-audit.schema.json` |
| `schemas/project-context.schema.json` | `contracts/documents/project-context.schema.json` |
| `schemas/prototype-baseline.schema.json` | `contracts/ui/prototype-baseline.schema.json` |
| `schemas/ui-fidelity.schema.json` | `contracts/ui/ui-fidelity.schema.json` |

## 验收

- 所有已注册运行契约及 Schema 指向安装包内真实文件，路径与技能归属一致，公共脚本根目录保持收敛。
- 原生 Hook、宿主命令、默认 Provider 注册及公开 Doctor/Handoff 入口不变。
- Node 20/22 核心测试、Node 22/24 Context Mode 测试、独立安装包 smoke 与入口语法检查均必须通过；实际宿主升级、跨宿主及远程 Provider 执行仍需分别记录，不以 CI 代替。
