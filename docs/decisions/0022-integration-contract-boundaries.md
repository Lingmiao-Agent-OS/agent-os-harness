# ADR-0022：集成契约边界收紧

## 状态

候选实现，等待独立分支 CI 与评审。

## 背景

前一轮静态审查发现，几处契约已经分别存在，但跨边界的约束仍有空档：

- Doctor 以脚本文件名或宽泛路径识别 AIB 归属，可能误删第三方同名 status line 或 dispatcher。
- 通用 artifact-draw 回执允许 PASS 记录把必需的交付检查标成 SKIPPED，也允许零字节输出。
- CNB setup 生成器仍会写出已经退役的 aib:zentao-fix。
- aib:go 的 brownfield 菜单信号没有注册到信号词汇，继续菜单也没有把恢复阶段传给对应的 owning Skill。
- dev-ship/v2 只在已经出现 Verify handoff 或 Review Tuple 时执行增强绑定；候选自报 digest 没有和留存记录做完整交叉校验。

## 决策

本候选只做确定性、低范围的边界收紧：

1. Doctor 仅接受当前插件根或明确的 AIB 安装路径段；第三方同名路径和前缀相似目录保持不识别。
2. artifact-draw 的 PASS 必须有 technical-output 与 non-destructive-delivery 两项 PASS，并且输出字节数大于零。BLOCKED 仍遵守既有 JSON Schema。
3. CNB 生成文本统一指向 dev-debug；历史变更记录保留原文。
4. brownfield 成为显式的 aib:go 信号；继续菜单按 checkpoint 阶段分流到 Build、Verify、Review、Ship，未知阶段回到 handoff 复核。
5. dev-ship/v2 必须留存恰好一个 Verify handoff 和一个 Review Tuple，并校验 candidate 的 SHA、diff digest、Verify handoff digest、Review Tuple digest 与留存记录一致。

## 边界

本候选不引入第二状态库、不扩大 aib:go 扫描面、不修改通用绘图技能的游戏项目边界，也不实现上游 P2 能力缺口。提示词体积治理和真实宿主/Provider 验收继续单独跟踪。
