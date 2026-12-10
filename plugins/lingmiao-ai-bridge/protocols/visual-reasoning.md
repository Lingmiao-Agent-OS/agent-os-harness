# Visual Reasoning Protocol

契约版本：`aib.visualization/v1`

本协议规定复杂设计和 Debug 对话中如何使用解释性 Mermaid/SVG，不替代 `dev-prototype`、`artifact-diag`、`dev-debug` 或正式任务/证据状态。

## 1. 两种视觉能力

| 能力 | 目的 | 是否默认出现 | 是否需要单独同意 |
| --- | --- | --- | --- |
| Visual Explanation Artifact | 展示 AI 当前的目标理解、架构关系、问题链、假设和证据 | 复杂设计/Debug 默认触发 | 内联 Mermaid/SVG 不需要 |
| Visual Companion | 让用户浏览、点击、比较视觉方案 | 只在视觉选择问题触发 | 启动浏览器前需要 |

解释性图示是对话中的辅助理解产物。它不代表用户批准，不代表执行授权，也不代表测试通过。

## 2. 触发规则

### 必须触发

满足任一条件时，先生成一张轻量解释图，再进入下一步：

- 两个或以上组件、服务、工作区或宿主参与；
- 存在多状态、异步链路、分支、重试或回滚；
- Debug 存在多个假设、最小探针或不稳定复现；
- 用户明确要求看架构、流程、交互、依赖、原因、失败链路或回滚路径；
- Verify/Review 需要对比候选版本、验证场景或剩余风险。

### 建议触发

需求包含“架构、流程、时序、状态、数据流、依赖、为什么、哪里失败、对比、回滚、交互”等关系性问题，且图比段落更容易减少歧义。

### 可以跳过

单行文案、机械重命名、确定性的单文件小修复、单条命令或已有有效图的重复说明。用户可以对当前回合要求暂不显示图，但仍需保留结构化摘要和证据边界。

## 3. 图类型选择

| 需要说明的内容 | kind | 首选 format |
| --- | --- | --- |
| 模块和连接 | architecture | mermaid |
| 步骤和分支 | flow | mermaid |
| 时间顺序和调用 | sequence | mermaid |
| 生命周期和状态 | state | mermaid |
| 数据经过哪些边界 | dataflow | mermaid |
| 症状、证据、假设、探针和修复 | causal | mermaid |
| 时间窗口、版本和阶段 | timeline | mermaid |
| 页面区域或空间关系 | wireframe | svg 或 artifact-diag |

复杂度超过现有 `artifact-diag` 默认预算时，应拆成 overview/detail；不应为了完整而生成难以阅读的大图。

## 4. 解释性图示的最小回答顺序

复杂设计或 Debug 的第一轮回答应尽量包含：

1. 一句话说明当前目标或问题；
2. 一张当前理解图；
3. 事实、假设和未知点；
4. 当前最小验证或实施动作；
5. 用户纠偏后更新同一 artifact，而不是创建无关联的新图。

事实与假设必须分开。建议使用实线表示已确认关系，虚线或明确标签表示假设/推断；颜色不能作为唯一状态编码。

## 5. Artifact 结构

最小字段由 `plugins/lingmiao-ai-bridge/contracts/visualization/visualization-artifact.schema.json` 定义。

关键要求：

- `id` 在同一项目/Run 内稳定；
- `revision` 从 1 单调递增；
- `purpose` 使用 align/design/debug/verify/review；
- `kind` 使用受控图类型；
- `format` 只允许 mermaid/svg；
- `source` 是可复制、可复现的源；
- `summary` 明确图要回答的问题；
- `facts[*].evidenceRefs` 非空；
- `hypotheses[*].status` 必须明确为 open/supported/rejected；
- `contextHash` 是绑定当前上下文的 SHA-256；
- `status` 使用 draft/accepted/verified/stale/superseded。

## 6. Debug 图的固定语义

```text
symptom → evidence → hypothesis → minimal probe → fix candidate → regression
```

在根因确认以前，`rootCause`、`fixCommit` 和“已解决”结论必须保持空值或未确认状态。三次修复失败后，图应体现架构复审，而不是继续叠加第四次未经复审的修复。

## 7. 生命周期

事件实现可以复用现有事件和证据通道，第一阶段不增加新的正式状态账本：

```text
visualization.proposed
  → visualization.updated
  → visualization.accepted
  → visualization.verified
  → visualization.stale
  → visualization.superseded
```

事件至少包含：

- `artifactId`
- `revision`
- `runId`
- `scope`
- `observedAt`
- artifact 的 `contextHash`

同一个 `artifactId + revision` 必须幂等。用户纠偏产生新 revision；代码、日志、环境或目标变化产生 stale。

## 8. Mermaid 和 SVG 安全

Mermaid：

- 禁止 HTML label、script、外部资源、`click`、回调、外部 URL 和指令块；
- 限制节点、边和源文本长度；
- 渲染失败时仍保留源代码和文本摘要；
- 不因为渲染成功而把图标记为批准或验证通过。

SVG：

- 禁止 `script`、`foreignObject`、事件属性、`javascript:`、外部 href 和外部 image；
- 需要 `title`、`desc`、`viewBox` 和可读文本；
- 不允许图形触发工具调用、文件写入或导航到未授权地址；
- 精确技术 SVG 优先由 `artifact-diag` 生成和校验。

## 9. CloudCLI 现有兼容通道

CloudCLI 当前已经能承载 v1 的视觉解释，不需要先增加新的渲染器或新的消息种类：

- `src/modules/chat/transcript/Markdown.tsx` 把 assistant、tool result、plan 等 Markdown 统一交给 `MermaidDiagram`；
- `src/modules/code-editor/markdown/MermaidDiagram.tsx` 按需加载 Mermaid，使用 `securityLevel: 'strict'`、`startOnLoad: false` 和错误回退；```mermaid``` 在流式未完整时显示源代码，完成后渲染 SVG；
- 项目工作区中的 SVG 可以通过 `![标题](相对路径.svg)` 进入现有 `MarkdownImage`，它经鉴权读取为 Blob URL，再以 `<img>` 显示；代码编辑器的媒体预览也将 `.svg` 识别为 `image/svg+xml`；
- CloudCLI 的 Markdown 未启用 `rehypeRaw`，因此模型直接输出原始 `<svg>...</svg>` 不作为任意 HTML 执行；```svg``` 目前是代码高亮，不是图形渲染；
- CloudCLI 的 `MessageKind` / `NormalizedMessage` 当前没有独立 visualization kind。v1 不要求修改它们，后续只有在需要独立 artifact 卡片、revision/status/evidence 操作时才增加结构化字段。

因此，v1 的默认输出规则是：

1. `format: mermaid`：把 `source` 作为 assistant Markdown 的 ```mermaid``` 代码块发送；
2. `format: svg`：由 `artifact-diag` 生成并写入当前 worktree 的受控相对路径，再用 Markdown 图片引用；
3. artifact 元数据仍由 Harness 保存和校验；CloudCLI 只负责现有 Markdown/图片显示。

这条兼容通道不改变 Visual Companion 的浏览器同意规则，也不把图示渲染成功当成执行或验证证据。

## 10. 三方消费边界

- Harness 负责触发、生成、校验、证据关联和 stale；
- CloudCLI 只读展示、展开、复制源和查看 evidence；
- 灵妙 APP 展示同一 artifact，可回传用户纠偏；
- Plane/Agent-OS 继续拥有正式 Feature/Bug/Task 状态；
- Octop Memory 只接收脱敏后的 accepted/verified 产物。

