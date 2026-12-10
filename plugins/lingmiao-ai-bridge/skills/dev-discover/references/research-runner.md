# research runner

**Load trigger:** Read before initializing, resuming, refreshing or deepening a deterministic research run.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### 确定性研究运行器

研究、证据语义判断和正式报告仍由当前宿主 Agent 完成；过程数据通过安装包内
`skills/dev-discover/scripts/discovery-run.mjs` 写入，不能仅手写一个 `status.json` 就宣布可恢复。
CLI 不调用模型或网络、不选择来源、不改 Feature/Task、checkpoint 或用户摘要。

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/dev-discover/scripts/discovery-run.mjs" init --slug topic --run-id run-1 --data init.json --plan-file plan.md --json
node "${CLAUDE_PLUGIN_ROOT}/skills/dev-discover/scripts/discovery-run.mjs" source --slug topic --run-id run-1 --data source.json --source-file retrieved.txt --digest-file digest.md --json
node "${CLAUDE_PLUGIN_ROOT}/skills/dev-discover/scripts/discovery-run.mjs" claim --slug topic --run-id run-1 --data claim.json --json
node "${CLAUDE_PLUGIN_ROOT}/skills/dev-discover/scripts/discovery-run.mjs" resume --slug topic --run-id run-1 --json
```

其他宿主用其安装包实际路径替换 `${CLAUDE_PLUGIN_ROOT}`，不能假设 Codex/Cursor
提供同名环境变量。`--project-root` 指定项目，`AIB_PROJECT_ROOT` 仍按统一协议优先。

- `init.json`：`mode` 为 `draft/process/run/codebase`，并提供非空 `decision`；
  `codebase` 还必须提供完整 `sourceCommit`。`plan.md` 记录问题、来源策略、
  新鲜度要求、搜索与代理预算、停止条件。仅在用户尚未授权的范围变化时另行确认。
- `source.json`：`id/kind/uri/publisher/version/accessedAt/license`；可加
  `publishedAt`，代码来源还需 `sourceCommit`。`kind` 为 `external/import/code/project-context`。
  外部原始网页保留无凭据 URL，本地报告用 `import`；项目记忆只能作问题背景。
  来源和 digest 按 ID 不可覆盖，保存 SHA-256；代码快照须与固定 Git commit 的实际文件字节一致。
- `claim.json`：`id/text/classification/external/confidence/sourceRefs`；每个引用为
  `{ "id": "src-01", "location": "section / line / timestamp" }`。新增 claim 为
  `unverified`，不能自报 `high`；无来源不能成为 observed/reported。import 只能支持
  已归因的 reported 外部陈述，不能直接提升为 observed。可用 `revises` 引用旧 claim，旧记录保留。
- `verify --data verification.json` 记录 `claimId/verdict/reviewer/reason/sourceRefs`；
  verdict 为 `verified/unverified/disputed/overturned`。外部 verified 至少需要另一个发布者。
  发布者字段检查不能证明数据真正独立，Agent 必须检查转载、共同数据源和具体语义。
- `status --data status.json` 记录 `status/reason/nextAction`，生命周期为
  `NOT_RUN/RUNNING/BLOCKED/FAILED/COMPLETE`；非 draft 的 COMPLETE 必须已有来源和 claims。
  COMPLETE 只表示本轮资料整理结束，未核实结论仍保留 unverified，不能当作事实验收 PASS。
- `continue --data continuation.json` 接受 `mode: refresh|deepen`、`scope/nextAction`，
  在同一运行追加范围和来源，保留先前结论。设置 claim 的 `freshnessDays` 时，
  `check/resume` 机械列出过期或无发布日期的 claims，Agent 决定复核范围并说明推翻结论的影响。
- `--expected-revision` 防止并行写者覆盖新进度。`events.jsonl` 是只追加的恢复日志，
  `status.json` 与 `claims.jsonl` 是可重建投影。resume 校验来源/计划哈希和当前项目归属后重建投影；
  截断日志、来源被改写、未知归属锁及越界路径均 BLOCKED，保留现场。已退出的本机锁拥有者可安全回收。

运行器返回的 `PASS` 仅指 `validationScope: stored-evidence-contract`，
`hostVerification` 固定 `NOT_RUN`；它不替代外部事实、语义 Review、宿主交互或正式报告验收。
原始输入先检查凭据并脱敏，运行器拒绝已识别凭据形态和带鉴权参数的来源 URL。
研究使用最小必要预算：可并行时按独立问题或独立视角分组；无子代理时顺序执行相同来源规则。
达到覆盖、无新增有效证据或预算耗尽即停止，把余项写入未决问题，不隐式增加研究轮次。
