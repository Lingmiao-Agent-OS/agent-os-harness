# 会话恢复独立审查

## 范围

- 基线：`main` `4e6e51f4fb66bf12667a558f4c8ba35738e1b8c2`
- 实现：`plugins/lingmiao-ai-bridge/scripts/lib/session-recovery.mjs`、`scripts/handoff.mjs`
- 相关协议、ADR、索引和实施状态同步

## 审查结论

代码审查结果为 `PASS`。未发现会把其他项目或 worktree 的日志自动混入当前恢复、覆盖用户摘要或正式任务状态、改写宿主原始日志、把推断事实当成确认事实的高风险问题。

## 已检查边界

- 项目归属优先依据日志中的 `cwd`、project、workspace、repo 或 worktree 元数据；Git worktree 根不一致的候选被排除，Claude 目录 slug 只能产生 `inferred`，不能伪造 `confirmed`。
- 显式 `--session` 和 `--log` 只选择已发现且未被项目隔离拒绝的候选。没有安全匹配时报告 `NOT_RUN`，不自动读取未知项目日志。
- 解析使用逐行流式读取，限制字节数和行数，坏 JSONL 行、读取异常和截断状态进入报告，恢复摘要不复制完整会话历史。
- 来源路径、宿主、会话 ID、时间范围、解析统计和 `confirmed` / `inferred` / `unknown` 分层进入 `.aib-runtime/handoff/`。原始日志只读保留。
- checkpoint 通过临时文件和 rename 合并 `nextStep`，保留旧指针到 `nextStepHistory`，保留其他任务字段；摘要和正式状态文件不参与写入。报告中的 checkpoint 凭据按字段脱敏，实际 checkpoint 原值保持不变。

## 验证状态

| 检查 | 状态 | 证据 |
|---|---|---|
| 隔离 fixture：项目/worktree 过滤 | PASS | `tests/aib-core/session-recovery.test.mjs` |
| 长日志与坏行 | PASS | 2,000+ 行 JSONL、坏行计数和原始文件保持不变 |
| checkpoint 指针合并 | PASS | 任务字段、摘要和原始日志保持不变，旧指针进入历史 |
| Node 语法 | PASS | `node --check` |
| GitHub Actions | PASS | 最终 PR head 的 [run 44994582960](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44994582960)，Node 20/22 核心与 Node 22/24 Context Mode 冷启动全部成功 |
| Claude Code、Codex、Cursor 真实宿主 | NOT_RUN | 当前未连接目标宿主日志目录 |

未验证的 CI 和真实宿主结果不在本审查中标为 `PASS`。
