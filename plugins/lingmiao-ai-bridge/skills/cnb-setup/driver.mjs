#!/usr/bin/env node
/**
 * CNB setup 的 NPC 模式驱动：在任意仓库里检查、生成和探测 NPC 配置。
 *
 * 零依赖，只要 Node 18+。之所以不用 js-yaml：目标仓库不一定有 node_modules，
 * skill 必须能直接 `node driver.mjs` 跑起来。
 *
 *   node driver.mjs lint [repo]                  检查现有 NPC 配置
 *   node driver.mjs plan [--extra spec] [--out dir]  生成配置片段（默认 8 个角色）
 *   node driver.mjs setup <repo> [--extra spec] [--key VAR]  直接生成配置（默认 8 个角色）
 *   node driver.mjs probe <model> [--type t]     探测网关上的模型/协议可用性
 *   node driver.mjs fields [filter]              列出全部 settings 字段
 */

import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'fs'
import path from 'path'
import { lintPipeline, lintRoles, pipelineRoleKeys } from './internal/lint.mjs'
import { generate, secretsTemplate } from './internal/generate.mjs'
import {
  FIELDS,
  ENGINE_IMAGE,
  NEXUS_BASE_URL,
  NEXUS_MODELS,
  ENGINES,
  AVAILABLE_MODELS,
  ENGINE_DEFAULT_MODEL,
  DEFAULT_ROLES,
  SECRETS_URL,
  baseModel,
} from './internal/spec.mjs'

const C = process.stdout.isTTY
  ? { r: '\x1b[31m', y: '\x1b[33m', b: '\x1b[36m', g: '\x1b[32m', d: '\x1b[2m', x: '\x1b[0m' }
  : { r: '', y: '', b: '', g: '', d: '', x: '' }
const MARK = { error: `${C.r}ERROR${C.x}`, warn: `${C.y}WARN ${C.x}`, info: `${C.b}INFO ${C.x}` }

function die(msg) {
  console.error(`${C.r}✗${C.x} ${msg}`)
  process.exit(2)
}

/* ------------------------------- lint ------------------------------- */

function cmdLint(argv) {
  const repo = path.resolve(argv[0] ?? '.')
  if (!existsSync(repo)) die(`目录不存在: ${repo}`)

  const pipelines = ['.cnb.yml', '.cnb.yaml', 'npc.yml'].filter(f => existsSync(path.join(repo, f)))
  const settingsPath = ['.cnb/settings.yml', '.cnb/settings.yaml']
    .map(f => path.join(repo, f))
    .find(existsSync)

  if (!pipelines.length && !settingsPath) {
    die(`${repo} 下没有 .cnb.yml / npc.yml / .cnb/settings.yml，这个仓库还没配 NPC`)
  }

  const all = []
  const roleKeys = []
  for (const f of pipelines) {
    const src = readFileSync(path.join(repo, f), 'utf8')
    all.push(...lintPipeline(f, src).list)
    roleKeys.push(...pipelineRoleKeys(f, src))
  }

  if (settingsPath) {
    const rel = path.relative(repo, settingsPath)
    const { rep } = lintRoles(rel, readFileSync(settingsPath, 'utf8'), roleKeys)
    all.push(...rep.list)
  } else if (roleKeys.length) {
    all.push({
      level: 'error',
      file: pipelines[0],
      line: roleKeys[0].line,
      code: 'no-settings',
      msg: `流水线里有角色 key（${roleKeys.map(r => r.name).join(' / ')}）但仓库没有 .cnb/settings.yml`,
      fix: '补 .cnb/settings.yml 的 npc.roles',
    })
  }

  const sorted = all.sort(
    (a, b) =>
      ['error', 'warn', 'info'].indexOf(a.level) - ['error', 'warn', 'info'].indexOf(b.level) ||
      a.file.localeCompare(b.file) ||
      a.line - b.line,
  )

  console.log(`${C.d}扫描 ${repo}${C.x}`)
  console.log(`${C.d}文件: ${[...pipelines, settingsPath && path.relative(repo, settingsPath)].filter(Boolean).join(', ')}${C.x}\n`)

  for (const d of sorted) {
    console.log(`${MARK[d.level]} ${d.file}:${d.line}  ${C.d}[${d.code}]${C.x}`)
    console.log(`      ${d.msg}`)
    if (d.fix) console.log(`      ${C.g}→ ${d.fix}${C.x}`)
  }

  const n = { error: 0, warn: 0, info: 0 }
  for (const d of sorted) n[d.level]++
  const summary = `${n.error} error / ${n.warn} warn / ${n.info} info`
  console.log(sorted.length ? `\n${summary}` : `${C.g}✓${C.x} 无问题（${summary}）`)
  process.exit(n.error ? 1 : 0)
}

/* ------------------------------- plan ------------------------------- */

/** spec 语法：`Name:engine[:model]`，逗号分隔多个角色。角色名可含中文。 */
function parseSpec(spec) {
  return spec.split(',').map(part => {
    const [name, engine, model] = part.split(':').map(s => s.trim())
    if (!name) die(`spec 片段缺角色名: ${part}`)
    if (!ENGINES.includes(engine)) die(`引擎必须是 ${ENGINES.join(' / ')}，收到 "${engine ?? ''}"（片段 ${part}）`)
    // 不在可选清单里的模型只提示，不拦——nexus 上的模型会变
    const allModels = [...AVAILABLE_MODELS.native, ...AVAILABLE_MODELS['claude-code']]
    if (model && !allModels.includes(model)) {
      console.error(
        `${C.y}!${C.x} ${model} 不在已知清单内（${allModels.join(' / ')}），` +
          `用 probe 确认可用性；档位后缀要紧贴模型名，不能有空格`,
      )
    }
    return { name, engine, model: model || undefined, byok: true }
  })
}

function cmdPlan(argv) {
  const extraIdx = argv.indexOf('--extra')
  const extra = extraIdx >= 0 ? argv[extraIdx + 1] : null
  const outIdx = argv.indexOf('--out')
  const out = outIdx >= 0 ? argv[outIdx + 1] : null

  const roles = resolveRoles(extra, 'NEXUS_API_KEY')
  const { pipelineYml, settingsYml } = generate(roles)
  const secrets = secretsTemplate()

  if (out) {
    mkdirSync(out, { recursive: true })
    writeFileSync(path.join(out, 'npc.yml'), pipelineYml + '\n')
    writeFileSync(path.join(out, 'settings.yml'), settingsYml + '\n')
    writeFileSync(path.join(out, 'npc-env.yml'), secrets + '\n')
    console.log(`${C.g}✓${C.x} 已写入 ${out}/{npc.yml,settings.yml,npc-env.yml}`)
    return
  }

  console.log(`${C.b}=== npc.yml（${roles.length} 个角色）===${C.x}`)
  console.log(pipelineYml)
  console.log(`\n${C.b}=== .cnb/settings.yml ===${C.x}`)
  console.log(settingsYml)
  console.log(`\n${C.b}=== 密钥仓库 npc-env.yml ===${C.x}`)
  console.log(secrets)
}

/* ------------------------------- probe ------------------------------ */

/**
 * 打一次真实请求确认模型/协议可用。BYOK 配错的表现是 503 / 401 而非报错信息，
 * 提前探一次比等 NPC 在 Issue 里失败便宜。
 */
async function cmdProbe(argv) {
  const model = argv.find(a => !a.startsWith('--'))
  if (!model) die('用法: probe <model> [--type messages|chat-completions] [--base url]')
  // 注意 indexOf 缺失时返回 -1，argv[0] 恰是模型名——必须先判 includes
  const flag = (name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback)
  const type = flag('--type', NEXUS_MODELS[baseModel(model)]?.protocols?.[0] ?? 'messages')
  const base = flag('--base', NEXUS_BASE_URL).replace(/\/$/, '')
  const key = process.env.NEXUS_API_KEY ?? process.env.PLUGIN_API_KEY
  if (!key) die('需要 NEXUS_API_KEY 或 PLUGIN_API_KEY 环境变量')

  const isMsg = type === 'messages'
  const url = `${base}/v1/${isMsg ? 'messages' : 'chat/completions'}`
  const headers = isMsg
    ? { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }
    : { 'content-type': 'application/json', authorization: `Bearer ${key}` }
  const body = { model, max_tokens: 16, messages: [{ role: 'user', content: 'ping' }] }
  if (!isMsg) delete body.max_tokens

  console.log(`${C.d}POST ${url}  model=${model}${C.x}`)
  let res, text
  try {
    res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) })
    text = await res.text()
  } catch (e) {
    die(`请求失败: ${e.message}`)
  }

  if (res.ok) {
    console.log(`${C.g}✓${C.x} ${res.status} — ${model} 在 ${type} 上可用`)
    return
  }
  console.log(`${C.r}✗${C.x} ${res.status}`)
  console.log(text.slice(0, 600))
  if (text.includes('format_type_mismatch')) {
    const other = isMsg ? 'chat-completions' : 'messages'
    console.log(`${C.y}→${C.x} 协议不匹配，这个模型换 api_type: ${other} 试试`)
  }
  if (text.includes('no_available_providers')) {
    console.log(`${C.y}→${C.x} 网关不认这个模型名。档位后缀（[1m]）必须紧贴模型名，中间不能有空格`)
    console.log(`${C.y}→${C.x} 已知可用：${AVAILABLE_MODELS.join(' / ')}`)
  }
  if (res.status === 401) {
    console.log(`${C.y}→${C.x} 401：密钥无效，或 base_url 指向了只讲 chat-completions 的 CNB 网关`)
  }
  process.exit(1)
}

/* ------------------------------- setup ------------------------------ */

/** 合并默认 8 角色 + --extra 指定的额外角色 */
function resolveRoles(extra, keyVar) {
  const extras = extra ? parseSpec(extra) : []
  return [...DEFAULT_ROLES, ...extras].map(r => ({ ...r, keyVar: keyVar ?? r.keyVar ?? 'NEXUS_API_KEY' }))
}

/** 检查 YAML 中是否已有指定的顶层 key（npc.yml 里的角色名） */
function hasTopLevelKey(yaml, key) {
  return new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:`, 'm').test(yaml)
}

/** 检查 settings.yml 中 npc.roles 数组是否已有指定 name 的角色 */
function hasRoleName(yaml, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`^\\s*- name:\\s*${escaped}\\s*$`, 'm').test(yaml)
}

/**
 * 在目标项目直接生成 NPC 配置。
 *
 * 默认写入 8 个角色（claude-code × 4 + native × 4）。
 * 可选参数：
 * 1. --extra <spec>: 在 8 个默认角色基础上追加自定义角色
 * 2. --key <VAR>: 指定环境变量名（默认 NEXUS_API_KEY），便于按项目统计用量
 * 3. --secrets-repo <URL>: 指定密钥仓库地址（默认 lingmiaoai.com/npc-secrets）
 */
function cmdSetup(argv) {
  const nonFlags = argv.filter(a => !a.startsWith('--'))
  if (nonFlags.length < 1) {
    die('用法: setup <repo> [--extra <spec>] [--key VAR] [--secrets-repo URL]\n' +
        '默认写入 8 个角色（claude-code × 4 + native × 4），--extra 追加自定义角色')
  }
  const repo = nonFlags[0]

  const repoPath = path.resolve(repo)
  if (!existsSync(repoPath)) die(`目录不存在: ${repoPath}`)

  const extraIdx = argv.indexOf('--extra')
  const extra = extraIdx >= 0 ? argv[extraIdx + 1] : null

  const keyIdx = argv.indexOf('--key')
  const keyVar = keyIdx >= 0 ? argv[keyIdx + 1] : 'NEXUS_API_KEY'

  const secretsIdx = argv.indexOf('--secrets-repo')
  const secretsUrl = secretsIdx >= 0 ? argv[secretsIdx + 1] : SECRETS_URL

  const roles = resolveRoles(extra, keyVar)
  const { pieces, settingsYml } = generate(roles, { useSecretsRepo: true, secretsUrl })

  // 写入 npc.yml
  const npcPath = path.join(repoPath, 'npc.yml')
  const existingNpc = existsSync(npcPath) ? readFileSync(npcPath, 'utf8') : ''

  // 检查哪些角色已存在
  const newPieces = pieces.filter(p => !hasTopLevelKey(existingNpc, p.name))

  if (newPieces.length === 0) {
    console.log(`${C.y}!${C.x} npc.yml 中所有角色已存在，跳过`)
  } else {
    const newPipelineYml = newPieces.map(p => p.pipeline).join('\n')
    if (existingNpc) {
      writeFileSync(npcPath, `${existingNpc.trimEnd()}\n\n${newPipelineYml}`)
      console.log(`${C.g}✓${C.x} 已追加 ${newPieces.length} 个角色到 ${path.relative(repoPath, npcPath)}`)
    } else {
      const header = [
        '# 灵妙 NPC：默认 8 个角色（claude-code × 4 + native × 4）',
        '# 密钥从组织仓库 imports，镜像指向 lingmiao-cnb-npc-agents 制品库',
        '# native 模型名不带 [1m]，claude-code 带 [1m]',
        '',
        '# 提示词模板（通过 YAML anchor 共享）',
        '.prompt-templates:',
        '  claude-code: &prompt-claude-code |',
        '    你是一名全栈工程师，运行在 claude-code 引擎上（容器内调用 Claude Code CLI，',
        '    工具与 skill 由 AIB 插件体系提供）。',
        '    遇到任务直接动手：读代码、改文件、跑命令，直到完成为止。',
        '    回复结论前置，简洁有信息量，不确定的事直接说明而不是猜测硬做。',
        '',
        '    # 工作流程',
        '    1. 收到用户输入后，默认先调用 aib:go 技能分析用户意图，决定下一步行动',
        '    2. 特例：如果用户直接传入禅道 bug 链接（如 https://zentao.xmsxb.com/bug-view-17284.html），',
        '       跳过 aib:go，直接调用 dev-debug 技能修复',
        '',
        '  native: &prompt-native |',
        '    你是一名全栈工程师，运行在 native 引擎上（本仓库自有主循环与工具）。',
        '    遇到任务直接动手：读代码、改文件、跑命令，直到完成为止。',
        '    回复结论前置，简洁有信息量，不确定的事直接说明而不是猜测硬做。',
        '',
      ].join('\n')
      writeFileSync(npcPath, `${header}${newPipelineYml}`)
      console.log(`${C.g}✓${C.x} 已创建 ${path.relative(repoPath, npcPath)}（${newPieces.length} 个角色）`)
    }
  }

  // 确保 .cnb.yml 包含 npc.yml
  const cnbPath = path.join(repoPath, '.cnb.yml')
  if (existsSync(cnbPath)) {
    const cnbContent = readFileSync(cnbPath, 'utf8')
    if (!/^\s*- npc\.yml\s*$/m.test(cnbContent)) {
      // 在 include 数组中添加 npc.yml
      if (/^include:\s*$/m.test(cnbContent)) {
        const updated = cnbContent.replace(/^include:\s*$/m, 'include:\n  - npc.yml')
        writeFileSync(cnbPath, updated)
        console.log(`${C.g}✓${C.x} 已在 ${path.relative(repoPath, cnbPath)} 中添加 npc.yml`)
      } else {
        writeFileSync(cnbPath, `${cnbContent.trimEnd()}\n\ninclude:\n  - npc.yml\n`)
        console.log(`${C.g}✓${C.x} 已追加 include 到 ${path.relative(repoPath, cnbPath)}`)
      }
    }
  } else {
    writeFileSync(cnbPath, 'include:\n  - npc.yml\n')
    console.log(`${C.g}✓${C.x} 已创建 ${path.relative(repoPath, cnbPath)}`)
  }

  // .cnb/settings.yml：过滤已存在的角色
  const settingsDir = path.join(repoPath, '.cnb')
  const settingsPath = path.join(settingsDir, 'settings.yml')
  mkdirSync(settingsDir, { recursive: true })

  const existingSettings = existsSync(settingsPath) ? readFileSync(settingsPath, 'utf8') : ''
  const newRoles = pieces.filter(p => !hasRoleName(existingSettings, p.name))

  if (newRoles.length === 0) {
    console.log(`${C.y}!${C.x} .cnb/settings.yml 中所有角色已存在，跳过`)
  } else {
    const newSettingsContent = newRoles.map(p => p.settings).join('')
    if (existingSettings) {
      // 追加模式：检查是否已有 prompt 模板
      const needsTemplates = !existingSettings.includes('.prompt-templates:')
      const templatesBlock = needsTemplates ? settingsYml.split('npc:')[0] : ''
      writeFileSync(settingsPath, `${existingSettings.trimEnd()}\n${templatesBlock}${newSettingsContent}`)
      console.log(`${C.g}✓${C.x} 已追加 ${newRoles.length} 个角色到 ${path.relative(repoPath, settingsPath)}`)
    } else {
      // 新建模式：包含完整的 header + templates + roles
      writeFileSync(settingsPath, settingsYml)
      console.log(`${C.g}✓${C.x} 已创建 ${path.relative(repoPath, settingsPath)}（${newRoles.length} 个角色）`)
    }
  }

  // 提示用户配置环境变量
  console.log(`\n${C.y}⚠${C.x}  需要在组织密钥仓库配置环境变量：`)
  console.log(`    ${C.b}${keyVar}${C.x} = <your-nexus-api-key>`)
  console.log(`    仓库：${secretsUrl}`)
}

/* ------------------------------ fields ------------------------------ */

function cmdFields(argv) {
  const f = argv[0]?.toLowerCase()
  const rows = Object.entries(FIELDS).filter(([k, v]) => !f || k.includes(f) || v.toLowerCase().includes(f))
  if (!rows.length) return console.log(`没有匹配 "${f}" 的字段`)
  const w = Math.max(...rows.map(([k]) => k.length))
  for (const [k, v] of rows) console.log(`${C.b}${k.padEnd(w)}${C.x}  ${v}`)
  console.log(`\n${C.d}环境变量名 = PLUGIN_ + 字段名大写。CNB 不拆驼峰，字段名必须 snake_case。${C.x}`)
  const allModels = [...AVAILABLE_MODELS.native, ...AVAILABLE_MODELS['claude-code']]
  console.log(`${C.d}可选模型: ${allModels.join(' / ')}${C.x}`)
  console.log(`${C.d}默认: native → ${ENGINE_DEFAULT_MODEL.native}，claude-code → ${ENGINE_DEFAULT_MODEL['claude-code']}${C.x}`)
  console.log(`${C.d}镜像: native → ${ENGINE_IMAGE.native}${C.x}`)
  console.log(`${C.d}      claude-code → ${ENGINE_IMAGE['claude-code']}${C.x}`)
}

/* -------------------------------- main ------------------------------ */

const [cmd, ...rest] = process.argv.slice(2)
const table = { lint: cmdLint, plan: cmdPlan, setup: cmdSetup, probe: cmdProbe, fields: cmdFields }
if (!table[cmd]) {
  console.log(`用法: node driver.mjs <lint|plan|setup|probe|fields> [args]

  lint [repo]                       检查仓库的 NPC 配置（默认当前目录）
  plan [--extra <spec>] [--out dir] 生成配置片段（默认 8 个角色 + 可选额外角色）
  setup <repo> [--extra <spec>]     直接在目标项目生成配置（默认 8 个角色）
                [--key VAR]         指定环境变量名（默认 NEXUS_API_KEY）
                [--secrets-repo URL] 指定密钥仓库（默认 lingmiaoai.com/npc-secrets）
  probe <model> [--type t]          真打一次请求探测模型/协议可用性
  fields [filter]                   列出 settings 字段

示例:
  node driver.mjs lint ~/code/myrepo
  node driver.mjs plan --extra '审计员:claude-code:claude-opus-5[1m]'
  node driver.mjs setup . --extra '审计员:claude-code:claude-opus-5[1m]' --key PROJECT_API_KEY
  NEXUS_API_KEY=xxx node driver.mjs probe claude-opus-5 --type messages`)
  process.exit(table[cmd] === undefined && cmd ? 2 : 0)
}
await table[cmd](rest)
