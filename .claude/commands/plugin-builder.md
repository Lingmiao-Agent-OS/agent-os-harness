---
description: 创建新的插件包到 lingmiao-marketplace
argument-hint: [插件名称] [插件描述]
allowed-tools: Write, Read, LS, Bash(mkdir:*), Bash(ls:*)
---

# 创建插件包

在 lingmiao-marketplace 中创建新的插件包，包含完整的目录结构、配置文件和示例命令。

## 使用方法：

`/plugin-builder [插件名称] [插件描述]`

## 插件存在性检测

**重要**：在开始任何操作之前，必须先检测插件是否已存在。

### 检测步骤

1. **检查插件目录**
   ```bash
   ls -la plugins/{插件名称}/
   ```

2. **检查 marketplace.json**
   ```bash
   cat .claude-plugin/marketplace.json | jq '.plugins[] | select(.name == "{插件名称}")'
   ```

3. **判断插件状态**
   - 如果 `plugins/{插件名称}/` 目录存在 → 插件已存在
   - 如果 marketplace.json 中有对应条目 → 插件已注册

### 处理逻辑

**如果插件已存在**：
- 调用 **AskUserQuestion** 工具，询问用户选择操作模式：
  - **更新插件**：更新插件的配置和结构（跳转到"更新工作流程"）
  - **覆盖插件**：删除现有插件并重新创建（需用户二次确认）
  - **取消操作**：中止命令执行

**如果插件不存在**：
- 继续执行"准备工作"和"创建工作流程"

## 准备工作

**重要**：在执行过程中，如果遇到任何不确定的情况、需要用户确认的信息或遇到问题，请务必调用 **AskUserQuestion** 工具向用户询问，不要自行猜测或假设。

请调用 AskUserQuestion 工具，向用户收集以下信息：

### 必需参数

1. **插件名称**：插件的唯一标识符（小写字母、数字、连字符，如 `my-plugin`）
   - 将用于目录名、命令前缀等
   - 示例：`demo-plugin`、`internal-tools`

2. **插件描述**：插件的简要描述（中文）
   - 用于 README.md 和 marketplace.json
   - 示例：`Claude Code 自定义指令创建工具，帮助快速创建和管理自定义指令`

3. **插件作者信息**（可选，默认使用项目作者）：
   - 作者姓名（默认：陈鸿斌）
   - 作者邮箱（默认：chb@yundingyun.com）

4. **初始命令**（可选）：
   - 是否需要创建示例命令文件
   - 如果需要，提供命令名称和描述

**注意**：如果用户提供的插件名称已存在、描述不清晰或需要更多信息，请使用 AskUserQuestion 工具询问用户。

## 创建工作流程

**适用场景**：插件不存在时的创建流程。

**重要原则**：在执行每个步骤时，如果遇到以下情况，请立即调用 AskUserQuestion 工具：
- 插件名称已存在或格式不正确
- 需要用户确认某些配置选项
- 遇到错误或不确定如何处理
- 需要用户提供额外信息
- 发现与现有插件冲突的情况

### 步骤1：创建插件目录结构

创建插件的基础目录结构：

```bash
plugins/{插件名称}/
├── README.md
├── .claude-plugin/
│   └── plugin.json
└── commands/
    └── (命令文件)
```

**执行操作：**
```bash
mkdir -p plugins/{插件名称}/.claude-plugin
mkdir -p plugins/{插件名称}/commands
```

### 步骤2：创建 README.md

在 `plugins/{插件名称}/README.md` 创建插件说明文档。

**模板内容：**
```markdown
# {插件名称} 插件

{插件描述}

## 功能特性

- 🚀 **功能1** - 功能描述
- 📝 **功能2** - 功能描述
- 🎯 **功能3** - 功能描述

## 安装方法

```bash
/plugin install {插件名称}@lingmiao-marketplace
```

## 使用指南

### 命令名称

```bash
/{插件名称}:{命令名称} [参数]
```

该命令的功能说明。

## 配置说明

插件的配置说明（如有）。

## 版本历史

- v1.0.0 - 初始版本

## 作者

**{作者姓名}** - {作者邮箱}

## 许可证

MIT
```

**重要提示：**
- 使用中文编写
- 包含功能特性、安装方法、使用指南
- 遵循现有插件的格式规范

### 步骤3：创建 plugin.json

在 `plugins/{插件名称}/.claude-plugin/plugin.json` 创建插件配置文件。

**模板内容：**
```json
{
	"name": "{插件名称}",
	"description": "{插件描述}",
	"version": "1.0.0",
	"author": {
		"name": "{作者姓名}",
		"email": "{作者邮箱}"
	}
}
```

**重要提示：**
- 使用制表符缩进（与现有文件保持一致）
- name 必须与目录名一致
- description 与 README.md 中的描述保持一致

### 步骤4：创建初始命令文件（可选）

如果用户需要创建初始命令，在 `plugins/{插件名称}/commands/` 目录下创建命令文件。

**命令文件模板：**
```markdown
---
description: {命令描述}
argument-hint: [参数1] [参数2]
allowed-tools: Write, Read, LS, Bash(mkdir:*), Bash(ls:*)
---

# {命令名称}

{命令的详细说明}

## 使用方法：

`/{插件名称}:{命令名称} [参数]`

## 流程：

### 1. 步骤1

- 操作说明
- 注意事项

### 2. 步骤2

- 操作说明
- 注意事项

## 示例：

- 使用示例1
- 使用示例2

## 注意事项：

- 重要考虑
- 限制或要求
```

**重要提示：**
- 使用 YAML front matter 定义元数据
- description 和 argument-hint 必须填写
- allowed-tools 根据命令需要设置
- 使用中文编写详细说明

### 步骤5：更新 marketplace.json

在 `.claude-plugin/marketplace.json` 的 `plugins` 数组中添加新插件信息。

**添加内容：**
```json
{
    "name": "{插件名称}",
    "description": "{插件描述}",
    "source": "./plugins/{插件名称}",
    "category": "development"
}
```

**重要提示：**
- 添加到 plugins 数组的末尾
- 确保 JSON 格式正确（注意逗号）
- description 与 README.md 和 plugin.json 保持一致
- category 通常为 "development"

### 步骤6：验证创建结果

验证所有文件已正确创建：

```bash
# 检查目录结构
ls -la plugins/{插件名称}/
ls -la plugins/{插件名称}/.claude-plugin/
ls -la plugins/{插件名称}/commands/

# 验证 JSON 格式
cat plugins/{插件名称}/.claude-plugin/plugin.json | jq .
cat .claude-plugin/marketplace.json | jq .
```

**检查清单：**
- [ ] 插件目录已创建
- [ ] README.md 已创建且内容完整
- [ ] plugin.json 已创建且格式正确
- [ ] commands 目录已创建（如有命令文件）
- [ ] marketplace.json 已更新且格式正确
- [ ] 所有文件使用中文编写
- [ ] 文件格式符合现有插件规范

**验证时如发现问题：**
- 如果发现任何问题或错误，请使用 AskUserQuestion 工具询问用户如何处理
- 不要自行修复可能导致数据丢失的问题
- 对于格式错误，先询问用户确认后再修复

## 更新工作流程

**适用场景**：插件已存在时的更新流程。

**重要原则**：
- 更新操作必须谨慎，避免覆盖用户自定义内容
- 每个更新操作前必须调用 **AskUserQuestion** 工具征得用户同意
- 保留所有用户创建的自定义文件和配置

### 步骤1：分析现有插件结构

扫描并记录现有插件的完整结构：

```bash
# 列出所有文件
find plugins/{插件名称}/ -type f

# 检查 plugin.json
cat plugins/{插件名称}/.claude-plugin/plugin.json

# 检查 marketplace.json 中的条目
cat .claude-plugin/marketplace.json | jq '.plugins[] | select(.name == "{插件名称}")'

# 统计命令文件
ls -la plugins/{插件名称}/commands/
```

**记录内容：**
- [ ] 当前版本号
- [ ] README.md 是否存在及内容概要
- [ ] plugin.json 的完整结构
- [ ] commands 目录下的所有命令文件列表
- [ ] marketplace.json 中的描述和分类

### 步骤2：询问用户更新范围

调用 **AskUserQuestion** 工具，询问用户需要更新哪些内容：

**更新选项：**
1. **更新 plugin.json**
   - 同步最新的 JSON 结构
   - 保留现有的 name、version、author
   - 添加缺失的新字段（如有）

2. **更新 README.md**
   - 选项A：完全重写（会丢失自定义内容，需二次确认）
   - 选项B：仅更新模板结构，保留自定义内容
   - 选项C：不更新，保持原样

3. **同步 marketplace.json**
   - 更新描述和分类信息
   - 确保与 plugin.json 保持一致

4. **扫描 commands 目录**
   - 报告新增的命令文件
   - 报告已删除的命令文件
   - 询问是否需要为新命令创建示例文件

5. **版本号管理**
   - 保持当前版本
   - 升级补丁版本（如 1.0.0 → 1.0.1）
   - 升级次版本（如 1.0.0 → 1.1.0）
   - 升级主版本（如 1.0.0 → 2.0.0）
   - 自定义版本号

### 步骤3：执行更新操作

根据用户选择的更新范围，依次执行更新操作。

#### 3.1 更新 plugin.json

```bash
# 备份原文件
cp plugins/{插件名称}/.claude-plugin/plugin.json plugins/{插件名称}/.claude-plugin/plugin.json.backup
```

**更新内容：**
```json
{
	"name": "{保留原值}",
	"description": "{插件描述}",
	"version": "{根据用户选择更新}",
	"author": {
		"name": "{保留原值或更新}",
		"email": "{保留原值或更新}"
	}
}
```

**重要提示：**
- 使用制表符缩进
- 保留原有字段值（除非用户明确要求更改）
- 备份文件保留以便回滚

#### 3.2 更新 README.md

**选项A - 完全重写：**
```bash
# 备份原文件
cp plugins/{插件名称}/README.md plugins/{插件名称}/README.md.backup

# 使用新模板覆盖
# （参考"创建工作流程"中的 README 模板）
```

**选项B - 保留自定义内容：**
- 仅更新文档结构框架
- 保留"功能特性"、"使用指南"等自定义部分
- 更新"版本历史"部分，添加新版本记录

**选项C - 不更新：**
- 跳过此步骤

#### 3.3 同步 marketplace.json

查找并更新 marketplace.json 中的插件条目：

```bash
# 使用 jq 更新（示例）
jq --arg name "{插件名称}" --arg desc "{插件描述}" \
  '(.plugins[] | select(.name == $name) | .description) |= $desc' \
  .claude-plugin/marketplace.json > temp.json && mv temp.json .claude-plugin/marketplace.json
```

**更新内容：**
- description：与 plugin.json 保持一致
- category：根据插件性质调整（如需要）

#### 3.4 扫描并报告 commands 变化

```bash
# 列出所有命令文件
ls -la plugins/{插件名称}/commands/
```

**生成报告：**
- 新增命令文件：[列表]
- 已删除命令文件：[列表]（对比上次记录）
- 现有命令文件：[列表]

如果有新增命令文件，询问用户是否需要：
- 在 README.md 中添加使用说明
- 验证命令文件的 YAML front matter 格式

### 步骤4：验证更新结果

```bash
# 验证 JSON 格式
cat plugins/{插件名称}/.claude-plugin/plugin.json | jq .
cat .claude-plugin/marketplace.json | jq .

# 对比文件变化
diff plugins/{插件名称}/.claude-plugin/plugin.json.backup plugins/{插件名称}/.claude-plugin/plugin.json
```

**检查清单：**
- [ ] plugin.json 格式正确且包含必要字段
- [ ] marketplace.json 格式正确且信息同步
- [ ] README.md 内容完整（如更新）
- [ ] 版本号已正确更新
- [ ] 备份文件已创建
- [ ] 所有 JSON 文件可被 jq 正确解析

### 步骤5：清理备份文件

询问用户是否删除备份文件：

```bash
# 如果用户确认更新成功
rm plugins/{插件名称}/.claude-plugin/plugin.json.backup
rm plugins/{插件名称}/README.md.backup  # 如果有
```

**重要提示：**
- 仅在用户确认更新成功后删除备份
- 如果用户不确定，保留备份文件供后续检查

## 完成标志

当所有步骤完成后，显示总结信息：

### 创建模式完成信息

```
🎉 插件包创建完成！

📋 插件信息：
   插件名称: {插件名称}
   插件描述: {插件描述}
   插件版本: v1.0.0

📁 文件结构：
   plugins/{插件名称}/
   ├── README.md
   ├── .claude-plugin/
   │   └── plugin.json
   └── commands/
       └── {命令文件}

✅ 已更新：
   .claude-plugin/marketplace.json

💡 下一步：
   1. 编辑 README.md 添加详细功能说明
   2. 在 commands/ 目录下创建更多命令
   3. 测试插件功能
   4. 提交代码到仓库
```

### 更新模式完成信息

```
✅ 插件更新完成！

📋 插件信息：
   插件名称: {插件名称}
   原版本: v{旧版本号}
   新版本: v{新版本号}

🔄 更新内容：
   ✓ plugin.json - {已更新/未更新}
   ✓ README.md - {已更新/未更新/保留自定义内容}
   ✓ marketplace.json - {已同步/未更新}
   ✓ commands 目录 - {新增X个/删除X个/无变化}

📦 备份文件：
   {备份文件列表，如有}

💡 下一步：
   1. 验证更新后的功能是否正常
   2. 更新 README.md 中的版本历史
   3. 测试所有命令
   4. 提交代码到仓库
```

## 注意事项

### 0. 遇到问题时的处理

**重要**：在执行过程中，如果遇到以下任何情况，请立即调用 **AskUserQuestion** 工具向用户询问：

- 插件名称已存在或格式不符合规范
- 用户提供的描述不够清晰，需要更多细节
- 不确定应该使用哪个分类（category）
- 需要用户确认某些配置选项
- 创建文件时遇到权限或路径错误
- JSON 格式验证失败，需要用户确认
- 发现与现有插件或命令冲突
- 任何其他不确定的情况

**不要自行猜测或假设用户的意图，务必通过 AskUserQuestion 工具确认。**

### 1. 命名规范
- 插件名称使用小写字母、数字、连字符
- 避免使用特殊字符和空格
- 保持简洁且具有描述性

### 2. 文件格式
- README.md 使用 Markdown 格式
- plugin.json 使用 JSON 格式，制表符缩进
- 命令文件使用 Markdown 格式，包含 YAML front matter

### 3. 内容规范
- 所有文档使用中文编写
- 描述清晰、准确
- 遵循现有插件的风格和格式

### 4. 目录结构
- 严格按照标准目录结构创建
- commands 目录用于存放命令文件
- .claude-plugin 目录用于存放插件配置

### 5. marketplace.json 更新
- 确保 JSON 格式正确
- 添加到 plugins 数组末尾
- 保持与其他插件格式一致

## 参考示例

可以参考以下现有插件作为参考：
- `plugins/lingmiao-ai-bridge/` - AIB 原生插件
- `plugins/demo-plugin/` - 最小插件结构示例

## 常见问题

### Q1: 插件名称已存在怎么办？
A: 使用"插件存在性检测"功能，选择"更新插件"模式来更新现有插件，或选择"覆盖插件"完全重建。

### Q2: 如何添加多个命令？
A: 在 `commands/` 目录下创建多个 `.md` 文件，每个文件对应一个命令。

### Q3: 命令文件可以放在子目录吗？
A: 可以，如 `commands/dict/gen.md`，使用时通过 `/{插件名称}:dict:gen` 调用。

### Q4: 如何更新插件版本？
A: 使用更新模式时，可以选择自动升级版本号（补丁/次版本/主版本），或手动指定新版本号。

### Q5: marketplace.json 格式错误怎么办？
A: 使用 `jq` 工具验证 JSON 格式：`cat .claude-plugin/marketplace.json | jq .`

### Q6: 更新插件时如何避免丢失自定义内容？
A: 更新模式会自动创建备份文件（.backup 后缀），并提供选项保留自定义内容。建议选择"保留自定义内容"选项。

### Q7: 如何回滚更新？
A: 使用备份文件恢复：
```bash
mv plugins/{插件名称}/.claude-plugin/plugin.json.backup plugins/{插件名称}/.claude-plugin/plugin.json
mv plugins/{插件名称}/README.md.backup plugins/{插件名称}/README.md
```

### Q8: 更新插件后如何验证功能正常？
A: 按照"验证更新结果"的检查清单逐项验证，特别是 JSON 格式和命令文件的完整性。

---

**命令创建完成！** 🎉

使用方法：
```bash
/plugin-builder [插件名称] [插件描述]
```

