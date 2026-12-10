---
name: artifact-draw
description: 通过批准的图像 Provider 生成、编辑和交付通用位图及创意视觉资产。适用于插画、照片、产品视觉、封面、纹理、UI 样机、抠图、合成和图像变体。精确技术图和原生 SVG 使用 artifact-diag，需要确定性编辑时使用仓库中的可编辑矢量资产。
license: MIT
metadata:
  stage: artifact
  contract: artifact-draw/v2
  outputs: image-artifact, prompt-record, validation-evidence
---

# artifact-draw

artifact-draw 是 AIB 处理通用位图生成和图像编辑的单一入口。它交付图像或预览结果，同时交付紧凑的提示词记录、Provider 能力快照、结果回执和图像验证证据。它是产物能力，不是项目任务追踪器，也不创建第二套设计或交付流程。

## 通用边界

技能的默认行为与调用方的行业、产品、仓库和项目无关。领域名称可以作为调用方元数据传入，但不能改变本技能的操作语义、默认提示词、验收规则或 Provider 选择。技能不包含任何特定项目的目录、角色、品牌、世界观、素材规范或测试样例。

使用本技能处理插画、照片、产品视觉、封面、纹理、UI 样机、透明抠图、背景替换、对象移除、合成、风格迁移和同一资产的受控变体。

以下请求使用其他入口：

- 架构、流程、时序、状态、ER 和其他精确图使用 artifact-diag。
- 仓库原生 SVG、CSS、canvas、矢量图标或确定性内容修改直接使用可编辑源文件。
- PPTX、HTML Deck 或 PDF 演示流程使用 artifact-ppt。
- 图片只是页面或交互原型的一部分，且视觉契约仍需评审时使用 dev-prototype。

技能负责意图分类、提示词整形、操作选择、Provider 能力门禁、非破坏性交付和图像验证。它不安装 Provider，不复制凭据，不注册 Hook，不修改用户设置，不改变 Plane / Agent-OS 的正式任务状态，也不发布版本。

## v2 产物契约

每次运行生成一个 image-artifact/v2 回执；机器可读结构由 runtime/image-artifact.schema.json 定义，只读校验由 runtime/validate-image-artifact.mjs 执行。每条回执至少包含：

| 字段 | 要求 |
| --- | --- |
| schemaVersion | 固定为 2 |
| artifactId | 稳定的本地或 Provider 产物标识 |
| parentArtifactId | 变体或迭代必须绑定已接受的基线 |
| operation | generate、edit、composite 或 variant |
| intentClass | 通用用例 slug，例如 illustration-story、product-mockup、background-extraction |
| prompt / avoid | 实际发送的最终提示词和显式排除项，保留用户要求的原文 |
| references | 每张输入图的 id、顺序和角色 |
| request | 请求尺寸、透明度、输出格式、锁定元素和精确内容 |
| capabilitySnapshot | 调用前发现的操作、尺寸、透明度、多参考图和变体能力 |
| result | Provider、路由、模型（如可得）以及紧凑输出回执 |
| validation | 每项图像检查和对应状态、说明或证据 |
| status | PASS、FAIL、SKIPPED、NOT_RUN 或 BLOCKED |

结果回执只保存路径或预览 URL、MIME、实际宽高、字节数、SHA-256 和透明度等紧凑元数据。不要把 base64 大图、凭据、Bearer token、签名 URL、完整私有 endpoint 或包含秘密的提示词写入回执。

## Provider 与能力发现

必须至少有一个当前宿主批准的图像 Provider 可用。优先使用宿主提供的内置图像生成能力；image-mcp 是 AIB 已注册的常驻首选 Provider，但不是本技能唯一依赖。若 Provider 支持 server_info 或等价能力发现，先记录：

- 支持的操作：generate、edit、composite、variant。
- 尺寸、宽高比和最小尺寸规则。
- 透明背景是否可用。
- 最大参考图数量及多图顺序规则。
- 单提示词变体数量和批量限制。
- Provider 返回的实际尺寸、MIME、字节数和哈希是否可观察。

Provider 生命周期由 aib:doctor 管理，包括凭据、诊断、升级、修复和可用性检查。技能只能读取能力和错误，不能安装、修复或重写 Provider 设置。不能把凭据、base URL 或授权 Header 作为图像操作参数传入。没有可用 Provider 时返回 BLOCKED，并给出 aib:doctor 作为下一入口；不能静默切换到未批准的 Provider。

调用前：

1. 确认操作是预览还是项目交付。
2. 解析每张输入图的角色，不能把参考图默认当作编辑目标。
3. 检查 Provider 能否访问编辑目标；远端服务不能直接读取任意本地路径。
4. 在能力不支持尺寸、透明度、参考数量或变体数量时先返回 BLOCKED，除非用户明确接受调整。
5. 为每个不同资产准备独立请求；同一资产的候选才使用变体参数。

## 输入图角色

每张输入图都必须有稳定 id；多图请求保留显式顺序。可用角色为：

- edit-target：必须保留身份或布局并按请求修改的原图。
- style-reference：只提供媒介、笔触、色彩或光照方向。
- composition-reference：提供构图、镜头、留白或空间关系。
- subject-reference：提供主体外观、形状或身份锚点。
- supporting-insert：作为合成素材放入结果。

合成时标明画布或基底、每个 donor 素材和合成顺序。若用户没有说明一张图是要修改还是只作参考，先问一个聚焦问题。

## 操作路由

选择满足请求的最小操作：

| 用户意图 | 操作 | 处理要求 |
| --- | --- | --- |
| 根据描述创建新图 | generate | 生成一份生产提示词，并按请求产生候选 |
| 保留现有图像并改变指定部分 | edit | 标注 edit-target、锁定区域、改变项和排除项 |
| 将多张图组合成一个场景 | composite | 标注基底、素材角色、层次和保留规则 |
| 从一张基线产生受控替代方案 | variant | 保留基线，每次只改变一个声明维度 |
| 多个不同资产 | repeated calls | 每个资产单独记录，不能把无关请求拼成一个提示词 |

变体必须记录 parentArtifactId 或等价的基线引用。接受一个候选后生成版本化同级产物；未经明确替换请求不能覆盖已有资产。

## 提示词契约

将请求整理为紧凑的生产规格，只补充会明显改善结果的细节，不擅自增加角色、品牌、口号、事件、叙事或左右位置：

- Use case：通用用例 slug。
- Asset type：资产用途或展示位置。
- Primary request：用户原始目标。
- Input images：按顺序列出每张图及角色。
- Scene/backdrop：环境或背景。
- Subject：主体和动作。
- Style/medium：照片、插画、3D 或其他媒介。
- Composition/framing：视角、裁切、主体位置和安全留白。
- Lighting/mood：光线和情绪。
- Color palette / Materials：用户要求或确实有帮助的色彩与材质。
- Text (verbatim)：必须逐字渲染的文字。
- Constraints / Avoid：必须保留、必须改变和必须排除的内容。

编辑请求使用明确的 preserve clause，例如“只改变背景；保持主体、轮廓、比例、材质、颜色、标签和构图不变”。每次迭代都重复关键约束。用户已经给出详细提示词时只做语义归一，不进行创意扩写。

## 来源保护与精确内容

对于 edit 和 composite，先写出保护清单，再写改变清单。默认保护：

- 主体身份、轮廓、比例、姿态和结构；
- 材质、颜色、表面细节和用户指定的布局；
- 已批准的文字、数字、标签、Logo、尺寸和法律内容；
- 未请求改变的背景、阴影、光照和空间关系。

精确文字必须逐字放入提示词并在输出后检查拼写、标点、数量、位置和可读性。需要发布级精确内容时，应优先使用确定性文字、Logo、图表或安全区叠加；生成模型不能发明、改写、重排或替换这些内容。透明输出必须请求真实 alpha 通道；棋盘格预览不是透明证据。

## 尺寸、回执与非破坏性交付

用户指定比例、分辨率或投放位置时传入明确尺寸，并记录 requested 与 observed 尺寸。Provider 可以调整实际尺寸，但必须把差异写入回执和验证结果。每个输出记录 MIME、实际宽高、字节数、SHA-256、透明度和路径或预览位置。

项目交付流程：

1. 通过批准的 Provider 生成或编辑。
2. 读取输出和 Provider 回执。
3. 检查尺寸、MIME、文件完整性、alpha 和视觉结果。
4. 将接受的输出复制到仓库约定的资产路径。
5. 只有用户明确要求替换时才更新已有引用或覆盖文件。
6. 将 prompt、能力快照、Provider 回执和验证结果保存到产物记录。

预览结果可以显示给用户；没有要求项目文件时，只保留必要的运行时路径和回执。回执不得把大图内容塞入上下文。

## 验证门禁

检查每个候选并记录 PASS、FAIL、SKIPPED、NOT_RUN 或 BLOCKED：

- Subject：主体、数量、姿态和身份。
- Composition：构图、比例、焦点位置和安全留白。
- Style：媒介、渲染方式、色彩和光照。
- Text：要求的精确文字和可读性。
- References：锁定元素、来源保护清单和编辑不变量。
- Transparency：请求 alpha 时确实存在 alpha 且没有残留背景。
- Technical output：MIME、实际尺寸、文件完整性、字节数、哈希和路径。
- Non-destructive delivery：没有未经授权覆盖或丢失基线。

若需要一次针对性迭代，只改变一个已声明变量，保留基线，重新运行受影响的检查并记录前后两份回执。不得无限重试。PASS 不能包含 FAIL、BLOCKED 或 NOT_RUN 的必需检查。

## 失败处理与交接

- Provider 缺失、凭据无效或能力不满足：BLOCKED，转 aib:doctor。
- Provider 速率限制：保留原始错误和可用重试提示，按宿主策略等待，不循环重试。
- 本地编辑路径不可访问：请求宿主可见附件或批准的上传机制。
- 尺寸或透明度不匹配：记录实际值，明确接受差异或重新请求支持的参数。
- 输出不可读或验证失败：保留基线，标记 FAIL；原因可修复时最多做一次针对性更正。

成功交接给调用方：

- 接受的输出路径或预览结果；
- 操作、Provider 路由和能力快照；
- 最终提示词或提示词集合；
- requested / observed 尺寸和透明度；
- 每项验证状态及跳过理由；
- 后续需要的 Provider 修复、文档或发布入口。

项目 Feature 的规格、Tasks DAG、docsImpact 和发布证据仍由调用方拥有；artifact-draw 只贡献图像特有的记录和验证证据。
