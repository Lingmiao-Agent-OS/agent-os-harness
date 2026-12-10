/**
 * 生成目标仓库的 NPC 配置。
 *
 * 默认产出自包含的 npc.yml（8 个角色），不 include 本仓库 npc.yml——
 * 那边的镜像用 ${CNB_NPC_SLUG_LOWERCASE}，在别人仓库里会解析成对方路径、拉不到镜像。
 * 目标仓库应写死 IMAGE_PREFIX 下的 npc-native / npc-claude。
 */

import {
  ENGINE_IMAGE,
  SECRETS_URL,
  NEXUS_BASE_URL,
  NEXUS_MODELS,
  ENGINE_DEFAULT_MODEL,
  DEFAULT_ROLES,
  baseModel,
} from './spec.mjs'

/** @typedef {{name:string,engine:'native'|'claude-code',model?:string,byok?:boolean,keyVar?:string,slogan?:string,prompt?:string,settings?:Record<string,string>}} RoleSpec */

function ind(text, n) {
  const pad = ' '.repeat(n)
  return text
    .split('\n')
    .map(l => (l ? pad + l : l))
    .join('\n')
}

function yv(v) {
  const s = String(v)
  if (/^[\w.\-/:$]+$/.test(s) && !/^[-?:,[\]{}#&*!|>'"%@`]/.test(s)) return s
  return JSON.stringify(s)
}

function protocolFor(model) {
  return (NEXUS_MODELS[baseModel(model)]?.protocols ?? ['messages'])[0]
}

function sloganOf(role) {
  return role.slogan ?? (role.engine === 'claude-code' ? 'Claude Code CLI 驱动，插件体系完整' : '内置 agentic loop，轻量直连')
}

function promptOf(role) {
  if (role.prompt) return role.prompt
  const engine = role.engine

  if (engine === 'claude-code') {
    return [
      '你是一名全栈工程师，运行在 claude-code 引擎上（容器内调用 Claude Code CLI，工具与 skill 由 AIB 插件体系提供）。',
      '遇到任务直接动手：读代码、改文件、跑命令，直到完成为止。',
      '回复结论前置，简洁有信息量，不确定的事直接说明而不是猜测硬做。',
      '',
      '# 工作流程',
      '1. 收到用户输入后，默认先调用 aib:go 技能分析用户意图，决定下一步行动',
      '2. 特例：如果用户直接传入禅道 bug 链接（如 https://zentao.xmsxb.com/bug-view-17284.html），跳过 aib:go，直接调用 dev-debug 技能修复',
    ].join('\n')
  }

  // native 引擎
  return [
    '你是一名全栈工程师，运行在 native 引擎上（本仓库自有主循环与工具）。',
    '遇到任务直接动手：读代码、改文件、跑命令，直到完成为止。',
    '回复结论前置，简洁有信息量，不确定的事直接说明而不是猜测硬做。',
  ].join('\n')
}

function jobBlock(role, opts = {}) {
  const engine = role.engine
  const model = role.model ?? ENGINE_DEFAULT_MODEL[engine]
  const byok = role.byok ?? true
  const keyVar = role.keyVar ?? 'NEXUS_API_KEY'
  const useSecretsRepo = opts.useSecretsRepo ?? true
  const secretsUrl = opts.secretsUrl ?? SECRETS_URL

  const settings = { execution_engine: engine }
  if (byok) {
    settings.api_key = `$${keyVar}`
    settings.api_base_url = NEXUS_BASE_URL
    settings.api_type = protocolFor(model)
  }
  settings.model = model
  // 禅道凭证：claude-code 引擎走 AIB 的禅道 skill（zentao CLI），native 引擎走内置工具。
  // 两个引擎都需要密码，密码引用密钥仓库变量，不落本仓库也不进镜像；
  // 密钥仓库里没配就自动跳过禅道登录，不影响其他功能。
  // 账号/地址有代码默认值（lingmiao / zentao.xmsxb.com），需要改再显式补。
  if (useSecretsRepo) {
    settings.zentao_password = '$ZENTAO_PASSWORD'
  }
  Object.assign(settings, role.settings ?? {})

  const lines = [
    ...(byok && useSecretsRepo ? [`- imports: ${secretsUrl}`, `  stages:`] : ['- stages:']),
    `    - name: npc agent (${engine} / ${baseModel(model)})`,
    `      image: ${ENGINE_IMAGE[engine]}`,
    `      settings:`,
    ...Object.entries(settings).map(([k, v]) => `        ${k}: ${yv(v)}`),
  ]
  return lines.join('\n')
}

function roleAnchor(role, i, used) {
  const slug = role.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  let anchor = `npc-${slug || `${role.engine}-${i + 1}`}`
  while (used.has(anchor)) anchor = `${anchor}-${i + 1}`
  used.add(anchor)
  return anchor
}

/**
 * @param {RoleSpec[]} [roles]
 * @param {{useSecretsRepo?:boolean,secretsUrl?:string}} [opts]
 */
export function generate(roles, opts = {}) {
  const list = (roles?.length ? roles : DEFAULT_ROLES).map(r => ({ ...r }))
  const useSecretsRepo = opts.useSecretsRepo ?? true
  const secretsUrl = opts.secretsUrl ?? SECRETS_URL
  const jobOpts = { useSecretsRepo, secretsUrl }

  const used = new Set()
  const pieces = []
  for (const [i, role] of list.entries()) {
    const anchor = roleAnchor(role, i, used)
    const promptRef = role.engine === 'claude-code' ? '*prompt-claude-code' : '*prompt-native'
    pieces.push({
      name: role.name,
      anchor,
      pipeline: `.${anchor}: &${anchor}\n${ind(jobBlock(role, jobOpts), 2)}\n\n${role.name}:\n  issue.comment@npc: *${anchor}\n  pull_request.comment@npc: *${anchor}\n`,
      settings:
        `    - name: ${role.name}\n` +
        `      slogan: ${sloganOf(role)}\n` +
        `      prompt: ${promptRef}\n`,
    })
  }

  const pipelineYml = [
    '# 灵妙 NPC：8 个默认角色（claude-code × 4 + native × 4）。',
    '# 密钥从组织仓库 imports，镜像指向 lingmiao-cnb-npc-agents 制品库。',
    '# native 模型名不带 [1m]，claude-code 带 [1m]。',
    '',
    ...pieces.map(p => p.pipeline),
  ].join('\n')

  const promptClaudeCode = [
    '你是一名全栈工程师，运行在 claude-code 引擎上（容器内调用 Claude Code CLI，工具与 skill 由 AIB 插件体系提供）。',
    '',
    '## 工作流程',
    '收到用户输入后：',
    '1. **禅道链接快捷路径**：如果输入是 https://zentao.xmsxb.com/bug-view-*.html 格式的链接，直接调用 `dev-debug` 技能处理 bug 修复',
    '2. **默认路径**：其他所有输入先调用 `aib:go` 技能分析用户意图，根据分析结果决定下一步行动',
    '',
    '## 行为准则',
    '- 遇到任务直接动手：读代码、改文件、跑命令，直到完成为止',
    '- 回复结论前置，简洁有信息量',
    '- 不确定的事直接说明而不是猜测硬做',
  ].join('\n')

  const promptNative = [
    '你是一名全栈工程师，运行在 native 引擎上（本仓库自有主循环与工具）。',
    '遇到任务直接动手：读代码、改文件、跑命令，直到完成为止。',
    '回复结论前置，简洁有信息量，不确定的事直接说明而不是猜测硬做。',
  ].join('\n')

  const settingsYml = [
    '# 角色名须与 npc.yml 顶层 key 完全一致（区分大小写）。',
    '.prompt-templates:',
    '  claude-code: &prompt-claude-code |',
    ind(promptClaudeCode, 4),
    '',
    '  native: &prompt-native |',
    ind(promptNative, 4),
    '',
    'npc:',
    '  roles:',
    ...pieces.map(p => p.settings),
  ].join('\n')

  return { pipelineYml, settingsYml, pieces, roles: list }
}

export function secretsTemplate(keyVar = 'NEXUS_API_KEY') {
  return [
    '# 放在组织私有仓库，通过 npc.yml 的 imports 注入。',
    '# 各项目可在同一文件里用不同变量名，便于按项目统计用量。',
    `${keyVar}: <your-api-key>`,
    '',
    '# 禅道密码（可选）。不配则 claude-code 引擎跳过禅道登录，',
    '# AIB 的禅道 skill 不可用，其余功能不受影响。',
    '# 账号默认 lingmiao、地址默认 https://zentao.xmsxb.com，',
    '# 要改就在角色的 settings 里补 zentao_account / zentao_url。',
    'ZENTAO_PASSWORD: <your-zentao-password>',
  ].join('\n')
}
