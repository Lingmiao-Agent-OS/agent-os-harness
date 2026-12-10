# ADR-0018：统一前门路由信号与验证分流

- 状态：已批准，随本 PR 实施
- 日期：2026-11-27
- 范围：`plugins/lingmiao-ai-bridge/skills/go`、原生路由注册表及其核心校验
- 关联：ADR-0005、ADR-0006、ADR-0015、ADR-0016、PR #66、PR #67、PR #68

## 背景

近期 `dev-debug`、`dev-doc` 和通用 `artifact-draw v2` 已进入主干。统一入口
`aib:go` 仍然是用户理解目标和选择下一入口的唯一前门，但它的文字契约、路由
注册表和核心校验之间出现了三个漂移：

1. Route 结果中的 `statusSignals` 没有覆盖菜单和近期技能使用的
   `evidence`、`review`、`release`、`feature`、`failure`、`recover`
   和 `artifact`，同时容易让人误以为路由器可以扫描 Bug、Task 或文档文件。
2. 状态菜单的“测试、验收或发布”固定指向 `dev-verify`，没有表达已有验证证据
   后还要经过当前候选 Review，Review 通过后才进入交付的顺序。
3. `dev-doc/v2` 已拥有上下文、文档影响和候选审计运行时，但注册表没有声明这些
   脚本和 schema，导致安装包结构门禁不能保护该边界。

## 决策

### 1. 状态信号分层

`aib:go` 的读取面仍严格限定为：

- `.aib-runtime/checkpoint.json`
- `.aib-runtime/project-context.json`
- `.aib-runtime/handoff/index.json`

这些文件只提供运行时指针，不是 Feature、Bug、Task 或交付状态的权威来源。
Formal artifacts 只有在用户明确提供范围引用，或上述索引包含指针时，才可以成为
路由信号；路由器不得扫描项目目录来寻找它们。

注册表集中声明 signal vocabulary、来源、优先级和 fail-closed 行为：

- 缺失或无效索引：忽略该信号，回退当前请求或状态菜单；
- 过期上下文：不自动继续，转交 `dev-doc context` 刷新；
- 未限定范围的信号：不扫描仓库，要求明确引用或让用户从菜单选择；
- 显式入口和恢复请求优先于运行时提示。

### 2. 验证菜单按状态分流

状态菜单保留稳定的人类标签，但注册表为验证项增加机器可检验的分流：

| 状态 | 入口 |
| --- | --- |
| 缺少当前候选的验证证据 | `dev-verify` |
| 已有验证证据但缺少当前候选 Review | `dev-review` |
| Review 为 `PASS` 或明确批准的 `WAIVED` | `dev-ship` |

`aib:go` 每次仍只返回一个入口，不执行 Verify、Review 或 Ship。

### 3. dev-doc 路由契约完整注册

`dev-doc` 注册其 v2 运行契约：

- `scripts/doc-contract.mjs`
- `scripts/validate-project-context.mjs`
- `scripts/validate-doc-impact.mjs`
- `schemas/project-context.schema.json`
- `schemas/doc-audit.schema.json`

Skill frontmatter 同时声明 `dev-doc/v2`、模式、产出和
Plane / Agent-OS 的正式状态权威。

## 取舍与后果

- 入口可以理解更多状态，但不会因状态感知而扩大扫描范围或建立第二套任务账本。
- 用户继续使用自然语言；内部 route 名称和信号名不需要暴露给员工。
- Review 与交付顺序在菜单层和校验层一致，减少“有测试就直接发布”的误导。
- 真正的用户项目状态仍由下游 Skill、Plane / Agent-OS、GitHub/CNB 和宿主证据提供；
  本 PR 不建设后台 watcher、独立状态数据库或自动执行器。
- `docs/implementation-status.md` 等历史说明可能滞后，因此 `aib:go` 不把它们
  当作运行时信号；文档同步由 `dev-doc` 负责。

## 验证

本 PR 新增 `tests/aib-core/go-routing.test.mjs`，覆盖：

- 三条状态读取路径与完整 signal vocabulary；
- 不扫描仓库、只返回单一入口和 no-write 边界；
- artifact-draw v2 的五种模式、引用角色、Provider 能力发现和只读校验；
- dev-debug、dev-doc v2 以及恢复入口；
- 缺证据 → Verify、缺 Review → Review、PASS/WAIVED → Ship 的状态分流；
- 一次澄清问题和 Feature/Bug/MVP/document 边界保留。

核心 validator 同步检查前门注册、状态分流、dev-doc 运行契约和 Skill metadata。
