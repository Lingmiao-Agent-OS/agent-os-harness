# 需求澄清共用协议

适用于 dev-discover、dev-refine、dev-spec、dev-tasks（仅实施组织澄清）。该协议是共享 Agent 指令，不是新路由、必经阶段、任务状态或执行引擎。各 Skill 保留自己的领域策略和产物权责。

## 决策前沿与证据

- 先读当前项目/worktree、调用方点名材料、上游批准产物、既有 Feature/ADR、代码、配置、测试和历史。能查明的事实由 Agent 查，不能由猜测或询问代替；冲突显式呈现，区分已观察现状与批准目标。
- 按不确定性、影响、可逆性、风险、证据缺口和授权范围自适应选择策略；不让用户先选流程，不强制提问次数。简单明确的任务允许零提问。每轮只推进一个会改变当前产物或下一入口的关键问题，按前置依赖和信息增益排序；回答后重算前沿、淘汰不适用分支。开放式问题不预设选项、答案或推荐。
- 已确认决定与非目标按来源引用继承；除非有新证据、条件变化或用户明确修改，不重开。低风险可逆细节可依明确授权或既有惯例提出可纠正建议，记录依据与授权范围；不能把 Agent 提议写为用户批准。权限、资金、安全、数据丢失、不可逆或实质范围/体验变更等未决取舍必须取得必要批准，授权不代替事实或权限。
- 先回放已经知道的内容，再提出真正会改变契约的问题；解释为什么重要。提供真实选择和推荐，不为凑数生成伪选项。允许 Other 和用户自由补充；收到答案后核实是否解决本问题，不能把未回答当作默许。

### 共用交互：开放讨论、结构化选择与 Visual Companion

- 需要选择、确认、菜单或必填变量时，使用当前宿主实际提供的原生 `AskUserQuestion` 或经核实具有等价交互语义的宿主工具；不把普通文本菜单伪装成原生选择器。对有真实选择的结构化问题提供 2–4 个可执行选项，推荐项 label 末尾标记“(推荐)”，理由写入 description，保留 `Other` 自由输入；若只有唯一可行方向，不为凑数生成伪选项，先陈述理由并按宿主能力确认。开放式问题直接自然对话，不需要选择器。
- 当前宿主缺少必要的结构化工具时，明确标记该交互能力 `BLOCKED`，记录真实工具/能力缺口，不能宣称原生选择成功。仍可完成可独立处理的研究与开放式澄清；必要批准未取得时不得把整个发现标成 ready。用户主动提供明确批准或授权时按其实际意思记录，不伪造工具调用。
- 对页面、布局、流程、图示、视觉风格或空间关系，如果图示比文字更有效，在任何交互策略中都可以启用 visual companion。首次启用前单独征得同意；用户拒绝时保留同一问题的终端交互，不重复推销。视觉不是必经阶段。
- 用户同意后，启动 `${CLAUDE_PLUGIN_ROOT}/skills/dev-discover/visual-companion/start-server.sh`（其他宿主替换实际安装路径），按需使用 `--open`；先读取同目录 `visual-companion.md`。以返回的 URL 和实际服务状态为准，不声称浏览器已打开或用户已选择。每个视觉问题写入新的 HTML screen，并在下一轮读取 `state/events` 中与该 screen 文件名和 SHA-256 匹配的选择；事件日志只追加，旧页面排队事件不能成为新问题的答案。
- 中断后使用 `--resume-session <原session目录>` 恢复同一项目的页面和事件，不把新建 session 当作恢复。远程/容器环境必须确认宿主支持的端口访问路径，不默认公开监听，不泄露会话 key。视觉服务无法访问时记录 `BLOCKED` 的范围；不把静态 HTML 存在视作浏览器验收。若文字足以讨论，继续真实的终端交互。
- 视觉伴侣的临时页面、事件、PID 和 session key 统一位于当前 worktree 的 `.aib-runtime/brainstorm/`，遵循 `./runtime-storage.md`。Doctor 自动维护忽略规则。视觉选择仅为决策证据；正式结论写入当前阶段的既有权威文档，批准的视觉方向和证据引用交给 `dev-prototype` 生成正式原型，不复制 companion 临时 HTML 或提交会话密钥。



## 决策记录与恢复

使用已有 discovery/open-questions、feature-boundary、feature-spec 的未决问题、决策与 traceability 章节；Tasks 仅将本阶段拥有的实施组织问题记录在同一 tasks.md，引用上游决定。保留来源限定的稳定问题 ID（例如 featureRef + OQ-N 或源文件 + id）、问题、事实与证据、所选决定、理由、决策来源（用户确认/明确授权的 Agent 取舍/已有权威）、依赖、受影响引用、阻塞范围、状态 open/blocked/resolved/deferred。只由所属权威记录实际决定；其他阶段引用其 ID 和版本，不复制并维护第二份决策正文。对用户拒绝或暂缓记录实际决定及下一步，不自动开始开发。用现有 handoff/checkpoint、同 worktree 的最小草稿和正式文档恢复，不新建决策账本，不复制聊天全文或提交会话密钥。先读已确认记录与来源，再问下一未决问题。

## 收敛与交接

- Discover：目标、价值、约束、相关角色、方向和关键成功信号明确。
- Refine：稳定 Feature 的范围、行为、业务规则、状态、权限、异常、数据边界及关键未决决策明确；新视觉决定交 Prototype，全局决策交 Blueprint/Doc。
- Spec：上游约束已继承，契约一致、可执行可验收，关键问题无阻塞，必要批准取得。Spec 不重新开展需求访谈；实质新业务决定回 Refine。
- Tasks：实施成果、依赖、风险、验收与协作边界已确定；按需选择 direct-planning/collaborative-planning/reconciliation，已有授权内的简单计划不重复审批，重大取舍/必要授权须确认，未批准不得开始受影响实施。业务、原型、架构问题回所属权威；validate 只读。
- 无关键阻塞则停止询问，回放变化、风险、尚可延后的事项及下一入口。非阻塞问题注明影响、负责人和处理时点；阻塞问题不得降格为假设。必要批准未取得、工具缺失或事实不足则标明 BLOCKED 或 NOT_RUN，不能用假设或用户沉默冒充批准。明确授权内可逆决定不重复审批。暂缓/拒绝不进入开发。
- 简单 Feature 可在一次 Agent 执行内顺序完成 Refine 与 Spec 的检查和产物，整体批准；高风险/实质业务变化分阶段确认。保留稳定 ID 和各自权威，不把一次整体批准扩张为实施权限。validate 模式只读，不能写批准、问题或迁移记录到正式文档。

## Visual Explanation Artifact

The existing Visual Companion remains optional and requires separate consent because it opens an interactive browser surface. That consent rule does not apply to an inline `aib.visualization/v1` explanation artifact. For complex design or Debug conversations, Harness may automatically show a lightweight Mermaid/SVG view of the current understanding, facts, hypotheses, evidence, and next probe. It is an aid for user correction, not approval, execution authorization, or test evidence. Read [visual-reasoning.md](visual-reasoning.md) for trigger, lifecycle, security, and stale rules.
