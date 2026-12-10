# 诘问协议（Grilling）

> 把模糊的想法/计划磨成清晰共识的通用诘问机制。被 brainstorming / office-hours /
> advanced-elicitation 等 skill 引用。
>
> 思想来源：mattpocock/skills 的 `grilling` 原语（https://github.com/mattpocock/skills）。
> 本文档是 aib 的再表述，不随上游演进同步。

## 四条铁律

### 1. 每个问题必须调用 `AskUserQuestion` 工具

提问不得以纯文本形式列选项——必须调用 `AskUserQuestion`。

- `options` 里写清楚每个选项的含义
- 推荐选项的 `label` 末尾加 `(推荐)`，`description` 写理由
- 用户可以直接点选，无需打字回答

❌ 反例：纯文本「你选 A、B 还是 C？」
✅ 正例：`AskUserQuestion`，A 是推荐项，label: `Postgres (推荐)`，description: `已有 docker compose 且需并发写`

### 2. 每个问题必须带推荐答案

调用 `AskUserQuestion` 时，推荐选项放第一个，`label` 末尾加 `(推荐)`，`description` 写一句理由——让用户可以直接点「推荐项」而不必思考。

❌ 反例：AskUserQuestion 的选项没有推荐标注，用户不知道选哪个
✅ 正例：第一个 option 是 `Postgres (推荐)`，description: `已有 docker compose 且需并发写`

### 3. 事实自查，决策问人

- **事实**（能从代码库、文件系统、git 历史、环境里查到的）→ **自己去查，绝不问用户**
- **决策**（涉及取舍、偏好、优先级、无法从现状推导的）→ **调用 `AskUserQuestion` 问**

❌ 反例：「你们项目用的是 TypeScript 还是 JavaScript？」（自己看 package.json）
✅ 正例：AskUserQuestion，问「跟现有 class 风格一致，还是趁机换函数式？」，推荐「保持一致」

判定口诀：**这个答案存在于仓库里吗？在 → 自己查。不在 → AskUserQuestion 问人。**

### 4. 决策树遍历，不用预设清单

不要列一串问题挨个问。**早期的答案会重塑后面该问什么**——用户说"这个只给内部用"，
那认证、限流、多租户这些分支就整片砍掉，不必再问。

做法：
- 先问影响面最大的那个决策（能砍掉最多后续分支的）
- 拿到答案后重新评估：哪些分支已经不需要了？哪些新分支冒出来了？
- 沿还活着的分支往下走，逐个解决依赖

### 5. 停止条件是共识，不是问完

诘问结束的信号是**用户确认「可以了，你理解对了」**，而不是"我把想问的都问完了"。

在用户确认之前，不要开始动手。如果你觉得已经清楚了，就复述一遍你的理解，
用 `AskUserQuestion` 问「我这样理解对吗？」——让用户来判断。

## 纯诘问模式 vs 产出模式

| 模式 | 用途 | 产出物 |
|---|---|---|
| **纯诘问** | 只想把事情想清楚 | 无。对话本身就是产出 |
| **产出模式** | 诘问后要落地 | design-doc / PRD / plan 等，由调用方 skill 决定 |

纯诘问模式是无状态的——不写任何文件。适合"我有个想法但还很乱，先聊清楚"这种场景。
