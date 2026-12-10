# ADR-0024：可视化推理契约与解释性图示路径

- 状态：候选，待独立分支验证与 Review
- 日期：2026-12-03
- 适用范围：灵妙 Agent Harness（AIB）
- 相关决策：ADR-0006、ADR-0012、ADR-0015、ADR-0017、ADR-0023

## 1. 背景

Harness 已经有三类互补能力：

- `dev-discover/visual-companion`：浏览器中的视觉头脑风暴和方案选择，事件绑定 screen SHA、项目/Worktree 隔离并支持中断恢复；
- `artifact-diag`：架构图、流程图、时序图、状态图和数据图，支持确定性 SVG、结构检查、来源保真和视觉证据；
- `dev-debug`：复现、最小化、假设、单变量探针、根因修复、红绿回归，以及 source/fix/candidate SHA 分离。

目前三类能力之间没有共同的可视化推理契约。Visual Companion 偏向需要用户点选的视觉决策，artifact-diag 偏向正式图形制品，而设计和 Debug 对话中还缺少一种轻量、可频繁更新的“当前理解图”。这会使用户只能从长段文字中判断 AI 是否理解了目标、问题链路和证据。

## 2. 决策

### 2.1 建立两条可视化路径

Harness 保留现有边界，同时增加统一的解释性产物契约。

1. **Visual Explanation Artifact（解释性图示）**

   服务于设计、需求对齐、Debug、Verify 和 Review 对话。复杂场景默认优先生成轻量 Mermaid；宿主不支持 Mermaid 或需要精确定位时使用已校验的 SVG。它用于帮助用户理解、纠偏和跟踪当前推理，不产生代码副作用，也不自动代表批准或执行证据。

2. **Visual Companion / dev-prototype（视觉选择与真实原型）**

   现有 Visual Companion 继续用于用户需要浏览、点击、对比和选择视觉方案的场景，并保留启动前的单独同意。确认后的视觉方向交给 `dev-prototype`；真实原型仍须经过自己的状态、事件、响应式、可访问性和浏览器证据门禁。

解释性图示可以自动出现，不要求为了显示一段 Mermaid 而启动浏览器。只有需要交互式视觉选择时才启动 Visual Companion。

### 2.2 统一 Visual Explanation Artifact v1

第一阶段采用结构化产物，不新增任务状态、会话权威、数据库或长期记忆实体。草稿可以只存在于当前 Run；被用户确认或被验证的图再绑定到现有 Feature、Bug、Candidate 或 Evidence。

最小产物契约为：

```json
{
  "schema": "aib.visualization/v1",
  "id": "va_...",
  "revision": 1,
  "purpose": "align|design|debug|verify|review",
  "kind": "architecture|flow|sequence|state|dataflow|causal|timeline|wireframe",
  "format": "mermaid|svg",
  "source": "...",
  "title": "...",
  "summary": "...",
  "facts": [],
  "hypotheses": [],
  "assumptions": [],
  "claims": [],
  "related": {
    "projectId": "...",
    "worktree": "...",
    "runId": "...",
    "sourceSha": null,
    "candidateId": null,
    "candidateSha": null
  },
  "evidenceRefs": [],
  "contextHash": "sha256:<64 lowercase hex>",
  "status": "draft|accepted|verified|stale|superseded",
  "createdAt": "...",
  "updatedAt": "..."
}
```

事实节点必须可以回指现有证据或用户确认事件；没有证据的内容只能作为假设、推断或提案出现。图形本身不能把推断伪装成系统事实。

### 2.3 自适应触发

**必须生成轻量解释图**的情况：

- 涉及两个或以上组件、工作区、服务或宿主；
- 有多个状态、异步步骤、分支或回退路径；
- Debug 中存在多个假设、边界传播或不稳定复现；
- 用户明确询问架构、流程、依赖、原因、交互或“哪里出错了”；
- Verify/Review 需要比较候选版本、场景状态或回滚路径。

**建议生成**的情况：

- 文字中出现架构、流程、时序、状态、数据流、依赖、对比、回滚、为什么、失败链路等关系性问题；
- 单纯文字容易让用户误解空间关系或因果关系。

**可以跳过**的情况：

- 单行文案、机械重命名、明确的小修复或单条确定性命令；
- 图无法增加理解，只会重复一张已有且仍然有效的图。

用户可以要求“先不用图”。此时保留结构化目标、事实和下一步；复杂 Debug 的证据门禁不因隐藏图而降低。

### 2.4 生命周期与更新

解释性图示使用以下生命周期：

```text
proposed → updated → accepted → verified
                         ↘ stale → superseded
```

用户纠偏、证据增加或模型关系变化时，更新同一个 artifact 的 `revision`，不要为同一个问题创建互不关联的新图。下列任一变化会把图标记为 `stale`：

- 关联的 source SHA、candidate SHA、日志窗口、环境或关键目标发生变化；
- 用户确认的术语、范围或架构边界发生变化；
- 图中引用的证据被替换、撤回或不再覆盖当前结论。

`stale` 不是失败，也不能继续作为当前结论使用；Harness 应重新生成或明确标记为历史版本。

### 2.5 三方边界

- **Harness**：决定是否触发、选择图类型、生成或校验 artifact、绑定 Run/Worktree/SHA/证据、计算 stale、记录用户纠偏和向 Octop Memory 的脱敏沉淀。
- **CloudCLI**：后续只读消费 visualization 事件，在会话里展示、展开、复制源代码和查看证据；不决定何时画图，也不把图转成执行授权。
- **灵妙 APP**：后续在主工作区和移动端展示同一 artifact，支持缩放、折叠和纠偏反馈；不建立第二份图状态。
- **Plane / Agent-OS**：继续拥有正式 Feature、Bug、Task 状态。
- **Octop Memory**：只沉淀 accepted/verified 且脱敏的图和摘要；draft 可以在 Run 结束后丢弃。

### 2.6 安全与可验证性

Mermaid 源码必须使用受控图类型和文本，禁止 HTML label、script、外部资源、click directive、回调和 URL 注入。SVG 必须禁止 script、foreignObject、事件属性、外部 URL 和可触发工具或写文件的交互。

结构校验只说明 artifact 符合机器契约，不代表语义正确、浏览器渲染通过、用户批准或代码验证通过。视觉渲染、来源保真和执行证据继续使用现有 `artifact-diag`、`dev-verify` 和 `dev-debug` 门禁。

### 2.7 CloudCLI 兼容落点

探索 CloudCLI 当前代码后确认，v1 不需要先为它增加新的 Mermaid/SVG 渲染器。现有聊天 Markdown 已通过 `src/modules/chat/transcript/Markdown.tsx` 复用 `MermaidDiagram`，```mermaid``` 会按需加载 Mermaid 并在流式中间态回退源代码；工作区 SVG 则可以由 `MarkdownImage` 通过鉴权 Blob URL 以 `<img>` 显示，代码编辑器也把 `.svg` 识别为 `image/svg+xml`。

因此 v1 的宿主兼容输出是：

- Mermaid 解释图写入 assistant Markdown 的 ```mermaid``` fenced block；
- 精确 SVG 由 `artifact-diag` 写入当前 worktree 的受控相对路径，并用 `![标题](相对路径.svg)` 引用；
- Harness 继续保存 artifact 元数据、证据和 stale 状态，CloudCLI 只读显示现有 Markdown/图片；
- 原始 `<svg>` HTML 和 ```svg``` 代码块不作为 v1 的显示协议；需要独立 artifact 卡片、revision/status/evidence 操作时，再评估增加 `NormalizedMessage.visualization`，不提前扩大 CloudCLI 的消息协议。

## 3. 技能接入

- `dev-discover`：复杂需求先输出 `purpose=align` 的目标、范围、约束和未决问题图；Visual Companion 仍只用于交互式视觉选择。
- `dev-prototype`：可以消费 `accepted` 的解释图中的用户路径、状态和事件，但不能把解释图自动当成已批准原型。
- `dev-debug`：输出 `purpose=debug` 的因果或时序图；事实绑定 evidence，假设保持显式；三次修复失败后更新为架构复审图。
- `dev-verify`：可以输出场景/状态图；图只辅助阅读，不能替代测试证据；candidate 变化后重新计算 stale。
- `dev-review` / `dev-ship`：可以输出候选版本、风险和回退图；旧图不能跨 candidate 复用。

## 4. 分阶段实施

### P0：Harness 内部契约

- 增加 `visualization-artifact.schema.json` 和只读校验器；
- 增加触发规则和解释性图示协议；
- 接入 `dev-discover`、`dev-debug`、`dev-verify` 的引用和回归测试；
- 不修改 CloudCLI、APP 和正式任务/会话状态。

### P1：宿主消费

- v1 先通过 CloudCLI 已有的 assistant Markdown 兼容通道展示：```mermaid``` 由现有 MermaidDiagram 渲染，受控相对路径 SVG 由 MarkdownImage 显示；
- 保留源代码、文本摘要和已校验 SVG 回退；
- 只有独立 artifact 卡片和状态操作成为真实需求时，才增加 CloudCLI 结构化 visualization 字段；
- APP 复用同一 artifact，在主工作区和移动端展示。

### P2：证据与记忆

- accepted/verified 图绑定 Feature、Bug、Candidate 和现有 evidence；
- 脱敏后沉淀到 Octop Memory；
- 代码、环境或日志窗口变化后自动 stale。

### P3：度量

记录用户纠偏率、重复 Debug 次数、首次定位时间、图过期复用率和图对返工的影响，用真实运行结果调整触发策略。

## 5. 不做的事

本 ADR 不新增独立 Visual Reasoning Skill、第二个浏览器服务、第二套任务/会话账本、自动批准器、自动根因判定器、CloudCLI 核心运行时替代实现或新的长期记忆数据库。

