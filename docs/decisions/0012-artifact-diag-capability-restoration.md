# ADR-0012：artifact-diag 原生绘图能力恢复与上游融合

- 日期：2026-11-25
- 决策状态：已批准；第一阶段 Archify 结构运行时已合并，后续分期能力待推进
- 关联：ADR-0005、0006、0008、0009、0011

## 背景

原生 artifact-diag 已包含 SKILL、source record、Diagram Design 静态参考与第一阶段 Archify 结构运行时。旧 aib-diagram-design 的详细类型、视觉规范和绘制参考继续作为来源；独立 diagram-design Web Server 从未完整进入旧 Marketplace，不应把它误认为已迁移后丢失的运行时。Archify adapter 已完成 IR 校验、确定性布局、正交连线、内联 SVG/HTML 和原子输出；其余类型、交互、导出和宿主验收仍按本 ADR 分期推进。

## 决策

保持 artifact-diag 唯一原生技能入口，不增加全局 Hook、常驻 MCP 或旧 Web Server。恢复旧版有价值的规则、模板和可用代码，按需加载类型、设计系统及语义参考；不整批恢复旧技能。

### 上游融合

| 候选来源 | 目标能力 | 策略 |
|---|---|---|
| [Diagram Design](https://github.com/cathrynlavery/diagram-design) | 视觉规范、图形分类、模板、品牌、导入导出 | 主上游，尽可能吸收有效能力 |
| [Archify](https://github.com/tt-a1i/archify) | 结构化描述、确定性渲染、交互与架构溯源 | 主上游，优先复用成熟代码 |
| [Fireworks Tech Graph](https://github.com/yizhiyanhua-ai/fireworks-tech-graph) | 技术图、AI/Agent/RAG 表达、几何验证与动画 | 差异化补充 |
| [Draw.io Skill](https://github.com/Agents365-ai/drawio-skill) | 可编辑工程图、导入导出、增量维护 | 差异化补充 |
| [Visual Explainer](https://github.com/nicobailon/visual-explainer) | 技术叙事、图文组合 | 按需吸收 |
| [Excalidraw Skill](https://github.com/robonuggets/excalidraw-skill)、[Advanced](https://github.com/mismasilfver/excalidraw-skill) | 结构化编辑、布局与校验 | 辅助参考，不引入重复运行时 |

以上是已批准的调研与融合方向，不是已验证的能力声明；实施前核对仓库身份、固定 commit、许可证及文件级授权、依赖、实际代码和运行结果。Star 数不作为验收证据。不可用或不合规来源应明确记录并采用合规替代，不得虚构实现。维护 source-record、能力矩阵、来源与实现/测试锚点，说明吸收、改写、未吸收及原因。

### 原生运行设计

- 按意图自动选择 editorial（对客 SVG/HTML）、technical（技术 SVG/HTML）、interactive（交互 HTML）、editable（Draw.io）；用户无需学习模式名。
- 统一版本化 Diagram IR：节点、边、分组、语义、布局约束、来源、稳定 ID；优先用于程序化生成及增量维护。高审美定制允许直接创作 SVG，但同样接受实际渲染及语义验证；不能为统一 IR 牺牲表现力。
- AI 负责业务理解、语义与布局意图、视觉判断；程序负责布局/锚点、几何检测、渲染、格式转换与重复生成。优先复用成熟实现，不强制将 Python 重写为 Node。
- 类型覆盖架构/C4/云部署、流程/泳道/时序/状态、ER/类图/数据流、Agent/RAG/MCP/Harness/记忆，以及分层/矩阵/路线图等。支持按需加载其他有效类型。
- 交互目标包括节点详情、上下游高亮、调用链、缩放、折叠、多受众视图、源码证据及局部更新；明确区分已确认与推断关系。
- 输出按需为自包含 HTML、SVG、PNG、PDF、Draw.io；动画/GIF 为可选能力。artifact-ppt 可复用高质量 SVG，PPT 本身不在本 ADR 改造范围。
- 建议目录为 SKILL.md、source-record.md、references/、schemas/、assets/、scripts/、adapters/、tests/，具体以复用及最少依赖为准。
- 复用 ADR-0008 Playwright CLI；不恢复 agent-browser。可选依赖由 Doctor 诊断、经用户选择安装/修复/更新、验证结果；禁止静默安装或新常驻服务。过程文件与截图证据放 .aib-runtime/，正式交付遵循 ADR-0011 和项目既有约定。

### 质量与恢复

绘图任务内执行结构/语义校验、节点重叠、文字溢出、连线穿越、锚点、画布边界、中文字体、对比度和实际浏览器截图审查。根据图形类型区分合法交叉、嵌套与错误。自动修复默认最多三轮；主观审美为建议，不设全局硬门禁。客观失败不伪装 PASS；缺依赖 BLOCKED、未运行 NOT_RUN、适用性明确的跳过 SKIPPED。临时生成、验证后原子交付；失败保留上一有效版本，输出诊断和可恢复证据。

## 分期及验收

- P0：恢复旧规范；吸收 Diagram Design 有效规范/模板/脚本；实现 IR 基础、真实渲染验证与修复闭环、Playwright CLI 适配。视觉适配器已实现为独立运行时；真实 CLI/Chromium、截图审查和语义视觉观察仍需在目标宿主执行。
- P1：Archify 交互与确定性渲染；Fireworks 技术图形/AI 表达及校验；Draw.io 可编辑导入导出；选择性吸收技术叙事和结构化编辑。
- P2：动画/GIF、路径演示与架构漂移检查。

验收须有真实生成样例（中英文架构、流程、交互、可编辑图按阶段）、浏览器截图及几何/结构报告、正负向测试（溢出、错误边、依赖缺失、失败保留旧产物）、来源许可和固定版本记录；验证安装包独立运行、跨平台与 Claude Code/Codex/Cursor 宿主行为。区分静态检查、CI、真实渲染和宿主验收。不以提示词、目录存在或历史 CI 代替实际运行。各期未实现项显式记录，不得宣称整个技能完成。

## 当前状态

第一阶段 Archify adapter 已合并到 main，并有 7 项 Node 行为测试通过：版本化 architecture IR、确定性 grid/auto 布局、正交连线、节点重叠/标签溢出/viewBox/连线穿越/锚点方向等几何 P0 门禁、可访问内联 SVG/HTML、generic icon 和原子发布。Diagram Design 旧静态检查与 references 保留在 Skill 内。其他图形类型 renderer、交互 viewer、PNG/PDF/Draw.io/WebM 导出、源码证据和真实宿主验收仍为 `NOT_RUN` 或待实现；Playwright CLI 视觉捕获适配器已落地，但当前宿主缺少浏览器运行时仍为 `BLOCKED`。

## 2026-11-25 executable Archify increment

PR #53 已合并到 main（merge commit `6a3095791d44999bc7dc9564c124e069d672e07c`）；当前 main 已包含第一阶段可执行架构图切片，路径为 `plugins/lingmiao-ai-bridge/skills/artifact-diag/runtime/archify/`. It accepts a versioned architecture IR, validates IDs/endpoints/layout fields, performs deterministic grid or dependency-rank placement, emits orthogonal inline SVG connectors with accessible title/description, and publishes via an atomic rename. Generic icons were redrawn locally. The upstream brand catalog, network favicon capture, viewer, code-analysis workbench, and generated validator were excluded after file-level review. Local Node 20 evidence is 7/7 adapter tests passing, including deterministic geometry failure cases and atomic preservation; browser screenshot review, export adapters, interaction, automatic repair, source fidelity, and host acceptance remain pending.


## 2026-11-25 Playwright visual evidence increment

新增 `scripts/artifact-diag-visual.mjs`，复用既有 `inspectBrowser`、证据 schema 和校验器。它不改变 Archify renderer，不启动常驻服务器，也不调用安装器；候选 HTML 先做项目根 realpath 校验，再以隔离会话捕获命名 viewport 的 snapshot、screenshot、console 和 network 结果。浏览器捕获与语义视觉审查分开：没有显式 observation 时记录 `NOT_RUN`，依赖缺失记录 `BLOCKED`，失败保留命令与输出，只有带候选 SHA、截图 artifact 和语义 observation 的记录才可为 `PASS`。
