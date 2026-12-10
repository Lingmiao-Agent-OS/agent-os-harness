/**
 * NPC 配置检查。输入 .cnb.yml / npc.yml 与 .cnb/settings.yml 源码，
 * 输出带行号的诊断。每条规则都对应一个真实踩过的坑，见 SKILL.md § Gotchas。
 */

import { scanYaml, get, entry, items, str, deref } from './yaml-scan.mjs'
import {
  FIELDS,
  ENUM_FIELDS,
  BOOL_FIELDS,
  JSON_FIELDS,
  NUMERIC_FIELDS,
  ENGINE_IMAGE,
  NEXUS_MODELS,
  baseModel,
  EVENTS,
  UPSTREAM_NPC_YML,
} from './spec.mjs'

const LEVELS = { error: 0, warn: 1, info: 2 }

class Report {
  constructor() {
    this.list = []
  }
  add(level, file, line, code, msg, fix) {
    this.list.push({ level, file, line, code, msg, fix })
  }
  get errors() {
    return this.list.filter(d => d.level === 'error')
  }
  sorted() {
    return [...this.list].sort(
      (a, b) => LEVELS[a.level] - LEVELS[b.level] || a.file.localeCompare(b.file) || a.line - b.line,
    )
  }
}

/** 编辑距离 ≤2 的最近字段名，用于 snake_case 拼错提示 */
function nearest(name, pool) {
  const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const target = norm(name)
  let best = null
  let bestScore = 3
  for (const c of pool) {
    if (norm(c) === target) return c // 只差分隔符：驼峰写法必中这条
    const d = levenshtein(target, norm(c))
    if (d < bestScore) {
      bestScore = d
      best = c
    }
  }
  return best
}

function levenshtein(a, b) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j]
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return dp[b.length]
}

/** 检查单个 settings 映射 */
function lintSettings(rep, file, settings, anchors, ctx) {
  if (settings?.kind !== 'map') return
  const seen = new Map()
  for (const e of settings.entries) {
    const { key, keyLine } = e
    const val = str(deref(e.value, anchors))

    if (seen.has(key)) {
      rep.add('error', file, keyLine, 'dup-field', `settings 字段 ${key} 重复`, `删掉第 ${seen.get(key)} 行或本行`)
    }
    seen.set(key, keyLine)

    if (!(key in FIELDS)) {
      const guess = nearest(key, Object.keys(FIELDS))
      // CNB 只做「整体大写加前缀」，不拆驼峰：apiBaseUrl → PLUGIN_APIBASEURL，代码读不到
      const hint = /[A-Z]/.test(key)
        ? `字段名必须 snake_case。CNB 不拆驼峰，${key} 会变成 PLUGIN_${key.toUpperCase()}，代码读不到而静默回退默认值`
        : `未知字段${guess ? `，是否想写 ${guess}` : ''}`
      rep.add('error', file, keyLine, 'unknown-field', `${hint}`, guess ? `改成 ${guess}` : '删除该字段')
      continue
    }

    if (val == null) continue

    const isVar = val.startsWith('$') // $NEXUS_API_KEY 之类留到运行期展开，跳过值校验
    const allowed = ENUM_FIELDS[key]
    if (allowed && !isVar && !allowed.includes(val)) {
      rep.add('error', file, keyLine, 'bad-enum', `${key} 取值 ${val} 非法`, `可选：${allowed.join(' / ')}`)
    }
    if (BOOL_FIELDS.includes(key) && !isVar && !['true', 'false'].includes(val)) {
      rep.add('error', file, keyLine, 'bad-bool', `${key} 必须是 true / false，当前 ${val}`)
    }
    if (NUMERIC_FIELDS.includes(key) && !isVar && !/^\d+(\.\d+)?[kmKM]?$/.test(val)) {
      rep.add('error', file, keyLine, 'bad-number', `${key} 应为数字（可带 k/m 后缀），当前 ${val}`)
    }
    if (JSON_FIELDS.includes(key) && !isVar) {
      try {
        const p = JSON.parse(val)
        if (p === null || typeof p !== 'object' || Array.isArray(p)) throw new Error('not object')
      } catch {
        rep.add('error', file, keyLine, 'bad-json', `${key} 必须是 JSON 对象字符串`, `如 '{"key":"value"}'`)
      }
    }
    if (key === 'model') {
      // 上下文档位后缀（[1m]）是模型 ID 的一部分，但必须紧贴模型名。
      // 中间有空格时网关认不出整串，回 503 no_available_providers。
      const spaced = val.match(/^(\S.*?)\s+(\[\d+[mk]\])$/i)
      if (spaced) {
        rep.add(
          'error',
          file,
          keyLine,
          'model-suffix-space',
          `model 的档位后缀与模型名之间有空格，网关会判为未知模型并回 503 no_available_providers`,
          `改成 ${spaced[1]}${spaced[2]}`,
        )
      }
      ctx.model = spaced ? spaced[1] + spaced[2] : val
      ctx.modelLine = keyLine
    }
    if (key === 'api_key') ctx.apiKey = { val, line: keyLine }
    if (key === 'api_base_url') ctx.baseUrl = { val, line: keyLine }
    if (key === 'api_type') ctx.apiType = { val, line: keyLine }
    if (key === 'execution_engine') ctx.engine = { val, line: keyLine }
  }
}

/** settings 内跨字段的一致性检查 */
function lintCoherence(rep, file, ctx, stageLine) {
  const { apiKey, baseUrl, apiType, engine, model, modelLine } = ctx

  if (baseUrl && !apiKey) {
    rep.add(
      'error',
      file,
      baseUrl.line,
      'byok-no-key',
      '配了 api_base_url 但没有 api_key，不会进入 BYOK 模式，地址被忽略',
      '补 api_key，或删掉 api_base_url',
    )
  }
  if (apiType && !apiKey) {
    rep.add('warn', file, apiType.line, 'apitype-no-key', '非 BYOK 时 api_type 固定 chat-completions，此处无效')
  }
  if (apiKey && /^sk-|^[A-Za-z0-9]{20,}$/.test(apiKey.val) && !apiKey.val.startsWith('$')) {
    rep.add(
      'error',
      file,
      apiKey.line,
      'plaintext-key',
      '密钥疑似明文写进了配置',
      '改用 $VAR 引用，密钥放密钥仓库并通过 imports 注入',
    )
  }

  // claude-code 引擎的两条硬约束
  if (engine?.val === 'claude-code') {
    if (!apiKey) {
      rep.add(
        'error',
        file,
        engine.line,
        'cc-needs-byok',
        'claude-code 必须走 BYOK：非 BYOK 时 baseURL 指向 CNB 网关（.../-/ai-ide/v2），那里只讲 Chat Completions，CLI 握手直接 401 "user is not logged in"',
        '补 api_key / api_base_url / api_type: messages',
      )
    } else if (apiType && apiType.val !== 'messages') {
      rep.add(
        'error',
        file,
        apiType.line,
        'cc-needs-messages',
        `claude-code 说 Anthropic Messages 协议，api_type 却是 ${apiType.val}`,
        '改成 api_type: messages',
      )
    } else if (!apiType) {
      rep.add(
        'error',
        file,
        engine.line,
        'cc-missing-apitype',
        'claude-code + BYOK 缺 api_type，会按 chat-completions 发请求',
        '补 api_type: messages',
      )
    }
  }

  // nexus 上的模型/协议配对，只在确实指向 nexus 时校验。
  // 查表用剥掉档位后缀的基础名：1M 变体与基础模型同 provider、同协议。
  if (model && baseUrl?.val.includes('api.nexus.lingmiaoai.com')) {
    const entry = NEXUS_MODELS[baseModel(model)]
    const type = apiType?.val ?? 'chat-completions'
    if (!entry) {
      rep.add('info', file, modelLine, 'nexus-unknown', `${model} 不在本表内，用 probe 探一次协议可用性`)
    } else if (!entry.protocols.includes(type)) {
      // 未实测过的模型只提示，不武断判错
      rep.add(
        entry.verified ? 'error' : 'info',
        file,
        apiType?.line ?? modelLine,
        'nexus-protocol',
        entry.verified
          ? `nexus 上 ${model} 不支持 ${type}，该端点会以 format_type_mismatch 落到 503`
          : `${model} 的 ${type} 可用性未实测，预期是 ${entry.protocols.join(' / ')}；用 probe 确认`,
        `改成 api_type: ${entry.protocols[0]}`,
      )
    }
  }

  // 镜像与引擎必须成对：npc-claude 镜像预装了 CLI，但引擎仍由 PLUGIN_EXECUTION_ENGINE 决定
  if (ctx.image) {
    const isCc = ctx.image.includes('npc-claude')
    const wants = engine?.val ?? 'native'
    if (isCc && wants !== 'claude-code') {
      rep.add(
        'error',
        file,
        engine?.line ?? ctx.imageLine,
        'image-engine-mismatch',
        'npc-claude 镜像但引擎是 native：镜像里的 CLI 不会被用到',
        '补 execution_engine: claude-code',
      )
    }
    if (!isCc && ctx.image.includes('npc-native') && wants === 'claude-code') {
      rep.add(
        'error',
        file,
        engine.line,
        'image-engine-mismatch',
        'npc-native 镜像里没有 Claude Code CLI，引擎设成 claude-code 会启动失败',
        `换成 ${ENGINE_IMAGE['claude-code']}`,
      )
    }
  } else if (stageLine != null) {
    rep.add('error', file, stageLine, 'no-image', 'stage 缺 image，NPC 无从启动', `补 image: ${ENGINE_IMAGE.native}`)
  }
}

/** 逐个 stage 检查 */
function lintStages(rep, file, stages, anchors) {
  for (const stage of items(stages, anchors)) {
    if (stage?.kind !== 'map') continue
    const ctx = {}
    const imgEntry = entry(stage, 'image')
    if (imgEntry) {
      ctx.image = str(deref(imgEntry.value, anchors)) ?? ''
      ctx.imageLine = imgEntry.keyLine
      if (ctx.image.includes('bring/agents/agent')) {
        rep.add(
          'warn',
          file,
          ctx.imageLine,
          'upstream-image',
          '用的是上游 bring 镜像，不含本仓库的引擎与提示词改动',
          `换成 ${ENGINE_IMAGE.native}`,
        )
      }
    }
    const setEntry = entry(stage, 'settings')
    if (setEntry) lintSettings(rep, file, deref(setEntry.value, anchors), anchors, ctx)
    lintCoherence(rep, file, ctx, stage.line)
  }
}

/** 检查一个事件下的 job 列表 */
function lintJobs(rep, file, jobsNode, anchors, where) {
  const jobs = items(jobsNode, anchors)
  if (!jobs.length) {
    rep.add('warn', file, jobsNode?.line ?? 1, 'empty-event', `${where} 下没有 job`)
    return
  }
  for (const job of jobs) {
    if (job?.kind !== 'map') continue
    const imports = entry(job, 'imports')
    const stages = entry(job, 'stages')
    if (!stages) {
      rep.add('error', file, job.line, 'no-stages', `${where} 的 job 缺 stages`)
      continue
    }
    // imports 缺失时，$VAR 形式的密钥引用会展开成空串。
    // 只认裸 $VAR：${CNB_DOCKER_REGISTRY} 之类是流水线内置变量，不需要 imports。
    const needsSecret = /\$[A-Za-z_][A-Za-z0-9_]*/.test(
      JSON.stringify(stages).replace(/\$\{[^}]*\}/g, ''),
    )
    if (needsSecret && !imports) {
      rep.add('info', file, job.line, 'maybe-missing-imports', `${where} 用了 $ 变量但没有 imports，确认变量来自仓库/组织级 Secret`)
    }
    lintStages(rep, file, deref(stages.value, anchors), anchors)
  }
}

/** 检查 .cnb.yml 或 npc.yml */
export function lintPipeline(file, src) {
  const rep = new Report()
  const { root, anchors } = scanYaml(src)

  const inc = get(root, 'include', anchors)
  if (inc) {
    for (const it of items(inc, anchors)) {
      const v = str(it) ?? ''
      if (v.includes(UPSTREAM_NPC_YML) && v.includes('npc.yml')) {
        rep.add(
          'error',
          file,
          it.line,
          'upstream-include',
          'include 了上游 npc.yml：它指向 bring 镜像，且 include 的数组合并是追加语义，两份都引会让 stages 重复、agent 跑两遍',
          '只保留本仓库的 npc.yml',
        )
      }
    }
  }

  // 事件可以挂在 $（全部角色）或顶层角色名下
  let found = 0
  const walkScope = (scopeNode, label) => {
    if (scopeNode?.kind !== 'map') return
    for (const e of scopeNode.entries) {
      if (!EVENTS.includes(e.key)) continue
      found++
      lintJobs(rep, file, deref(e.value, anchors), anchors, `${label}.${e.key}`)
    }
  }
  if (root.kind === 'map') {
    for (const e of root.entries) {
      if (e.key === 'include') continue
      walkScope(deref(e.value, anchors), e.key)
    }
  }
  if (!found) {
    rep.add(
      'warn',
      file,
      1,
      'no-npc-event',
      `没有 ${EVENTS.join(' / ')} 事件；若 NPC 配置来自 include 的 npc.yml，此项可忽略`,
    )
  }
  return rep
}

/** 检查 .cnb/settings.yml 的 npc.roles，并与流水线角色名交叉比对 */
export function lintRoles(file, src, pipelineRoleNames = []) {
  const rep = new Report()
  const { root, anchors } = scanYaml(src)
  const npc = get(root, 'npc', anchors)
  const rolesEntry = npc?.kind === 'map' ? entry(npc, 'roles') : undefined
  if (!rolesEntry) {
    rep.add('error', file, npc?.line ?? 1, 'no-roles', '缺 npc.roles，NPC 不会出现在仓库里', '补 npc.roles[].name / prompt')
    return { rep, names: [] }
  }
  const names = []
  for (const role of items(deref(rolesEntry.value, anchors), anchors)) {
    if (role?.kind !== 'map') continue
    const nameEntry = entry(role, 'name')
    const name = str(deref(nameEntry?.value, anchors))
    if (!name) {
      rep.add('error', file, role.line, 'role-no-name', 'role 缺 name')
      continue
    }
    if (names.includes(name)) {
      rep.add('error', file, nameEntry.keyLine, 'role-dup', `角色名 ${name} 重复`)
    }
    names.push(name)
    if (!get(role, 'prompt', anchors)) {
      rep.add('warn', file, nameEntry.keyLine, 'role-no-prompt', `角色 ${name} 没有 prompt，行为由平台默认值决定`)
    }
  }
  // 角色名区分大小写，写错的顶层 key 会静默落回 $ 下的默认配置
  for (const { name, file: pf, line } of pipelineRoleNames) {
    if (names.includes(name)) continue
    const ci = names.find(n => n.toLowerCase() === name.toLowerCase())
    rep.add(
      'error',
      pf,
      line,
      'role-mismatch',
      ci
        ? `流水线角色 key "${name}" 与 npc.roles 的 "${ci}" 大小写不一致，会静默落回 $ 下的默认配置`
        : `流水线角色 key "${name}" 在 npc.roles 里不存在`,
      ci ? `改成 ${ci}` : `已定义角色：${names.join(' / ') || '（无）'}`,
    )
  }
  return { rep, names }
}

/** 从流水线里抽出「顶层 key 是角色名」的候选，供与 npc.roles 比对 */
export function pipelineRoleKeys(file, src) {
  const { root, anchors } = scanYaml(src)
  const out = []
  if (root.kind !== 'map') return out
  for (const e of root.entries) {
    if (e.key === 'include' || e.key === '$' || e.key.startsWith('.')) continue
    const scope = deref(e.value, anchors)
    if (scope?.kind !== 'map') continue
    if (scope.entries.some(x => EVENTS.includes(x.key))) out.push({ name: e.key, file, line: e.keyLine })
  }
  return out
}

export { Report }
