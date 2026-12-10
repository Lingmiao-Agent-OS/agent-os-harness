# ADR-0017：通用图像生成与编辑契约、Provider 能力发现与非破坏交付

- 日期：2026-11-27
- 决策状态：已批准；实现候选位于独立分支，待 CI 与 Review
- 范围：plugins/lingmiao-ai-bridge/skills/artifact-draw
- 关联：ADR-0005、ADR-0006、ADR-0012

## 背景

artifact-draw 已经覆盖生成、编辑、合成、变体、参考图角色、尺寸、透明度、精确文字和非破坏性交付，但 v1 主要由 prose 描述。路由只声明 image-artifact 输出，没有绑定可机器验证的 schema、Provider 能力快照或只读回执校验。image-mcp 也被标记为该技能的硬依赖，这会把通用绘图能力误绑定到单一 Provider。

上游审查了 OpenAI imagegen 的通用提示词与编辑规则、OpenAI creative-production 的来源保护与精确内容契约、codex-image-router 的紧凑 Provider 回执，以及通用 imagegen agent 的能力发现和 alpha/尺寸门禁。只吸收可跨领域复用的机制。

## 决策

### 1. 保持通用技能边界

artifact-draw 是跨领域的位图和创意视觉资产能力。调用方可以提供领域元数据，但技能不带任何项目、游戏、品牌、角色、目录、素材包或领域默认提示词。精确技术图、可编辑矢量源、PPT/PDF 和交互原型继续由 artifact-diag、仓库原生编辑、artifact-ppt 或 dev-prototype 负责。

### 2. 将 image-artifact 升级为 v2 机器契约

新增 runtime/image-artifact.schema.json 和只读 runtime/validate-image-artifact.mjs。回执固定包含：

- artifactId、operation、intentClass、prompt/avoid；
- parentArtifactId、参考图 id/顺序/角色；
- requested 与 observed 尺寸、透明度、精确内容和锁定元素；
- Provider capabilitySnapshot；
- provider、route、model（如可得）和紧凑输出回执；
- MIME、实际宽高、字节数、SHA-256、透明度、路径或预览位置；
- 每项验证状态和总状态。

校验器只检查记录，不调用 Provider、不安装组件、不修改文件、不创建任务状态。

### 3. 采用能力发现而不是 Provider 写死

调用前要求至少一个批准的图像 Provider 可用，并优先读取其操作、尺寸、alpha、参考图和变体能力。image-mcp 保留为常驻首选 Provider，但改为 approved-image-provider，不再是 artifact-draw 的 required_for 硬依赖。宿主内置图像能力可以直接满足同一契约。凭据、base URL 和授权 Header 仍由 Doctor/宿主管理，不能进入操作参数或回执。

### 4. 强化来源保护和精确内容

编辑和合成必须显式区分 edit-target、style-reference、composition-reference、subject-reference 和 supporting-insert。默认保护主体身份、轮廓、比例、材质、颜色、布局和已批准文字。精确标签、数字、Logo、尺寸和法律文本必须逐字校验；发布级内容在需要时使用确定性叠加或可编辑源，不把生成模型当作精确排版器。

### 5. 非破坏性变体与验证

变体和迭代必须绑定 parentArtifactId，保留基线，每次只改一个声明变量。默认不覆盖已有文件。验证覆盖主体、构图、风格、文字、引用不变量、透明度、技术输出和非破坏性交付。Provider 实际执行、视觉审查、人类批准、宿主附件和跨宿主验收仍记录为独立证据，不由静态校验器冒充 PASS。

## 不做的事

本 ADR 不增加 Provider 安装器、凭据同步、后台 watcher、自动 judge/refine 服务、第二任务账本、模型专用 API 适配器或游戏专用 taxonomy。真实 Provider 认证、图像生成、视觉验收和宿主联调不在本候选中宣称完成。

## 实施候选

- artifact-draw SKILL 升级到 artifact-draw/v2；
- route 增加通用输入、输出、模式、Provider policy 和 runtimeContracts；
- aib-contracts 注册 imageArtifact；
- 新增 schema、validator、Node 回归测试；
- source-record 记录上游来源及 absorbed/adapted/retired 处置；
- 更新实施状态和决策索引。

