/**
 * NPC 配置事实表。字段清单对齐 agent/src/config.ts 读取的 PLUGIN_* 变量，
 * 说明对齐 CONFIG.md；改动这两处时同步这里。
 */

export const IMAGE_PREFIX = 'docker.cnb.cool/lingmiaoai.com/cc/extends/lingmiao-cnb-npc-agents'
export const NPC_YML_URL =
  'https://cnb.cool/lingmiaoai.com/CC/EXTENDS/lingmiao-cnb-npc-agents/-/blob/main/npc.yml'
export const SECRETS_URL =
  'https://cnb.cool/lingmiaoai.com/npc-secrets/-/blob/main/npc-env.yml'
export const NEXUS_BASE_URL = 'https://api.nexus.lingmiaoai.com'

/** 引擎 → 镜像名。两个镜像分别由 .cnb.yml 的两条 amd64 流水线推送。 */
export const ENGINE_IMAGE = {
  native: `${IMAGE_PREFIX}/npc-native:latest`,
  'claude-code': `${IMAGE_PREFIX}/npc-claude:latest`,
}

/** 合法 settings 字段 → 用途。键即 snake_case 字段名。 */
export const FIELDS = {
  max_turns: '最大对话轮次，默认 300',
  model: '主模型，默认 deepseek-v4.1-flash',
  context_window: '上下文窗口，支持 200k / 1m 写法，默认 1000000',
  max_output_tokens: '单次回复最大输出 token，支持 8k 写法',
  reasoning_effort: '推理强度 low/medium/high；不配置即关闭思考',
  disable_thinking: 'true 时强制不发送任何推理字段',
  workspace_preflight: 'on/off，是否读取仓库 AGENTS.md 等规则注入提示词',
  tool_set: 'full/minimal，minimal 只留 bash/skills/comment',
  execution_engine: 'native / claude-code',
  user_agent: 'CNB 平台接口 User-Agent',
  system_prompt: '常规任务模式系统提示词',
  user_prompt: '常规任务模式用户输入',
  vision_model: '视觉工具模型，默认复用 model',
  compact_model: '上下文压缩模型',
  hermes_model: '自审模型',
  api_key: 'BYOK 密钥；传了才进 BYOK 模式',
  api_base_url: 'BYOK 网关地址',
  api_type: 'BYOK 协议 chat-completions / responses / messages',
  api_headers: 'JSON 对象字符串，附加请求头',
  api_body: 'JSON 对象字符串，附加请求体字段',
  only_reasoning: 'BYOK 下默认 true，设 false 关闭',
  vision_api_key: '视觉模型专用密钥',
  vision_api_base_url: '视觉模型专用网关',
  vision_api_type: '视觉模型专用协议',
  vision_api_headers: '视觉模型专用请求头',
  vision_api_body: '视觉模型专用请求体字段',
  zentao_password: '禅道密码，不配即跳过登录（仅 claude-code）',
  zentao_url: '禅道地址，默认 https://zentao.xmsxb.com',
  zentao_account: '禅道账号，默认 lingmiao',
}

export const API_TYPES = ['chat-completions', 'responses', 'messages']
export const ENGINES = ['native', 'claude-code']
export const BOOL_FIELDS = ['disable_thinking', 'only_reasoning']
export const ENUM_FIELDS = {
  api_type: API_TYPES,
  execution_engine: ENGINES,
  tool_set: ['full', 'minimal'],
  workspace_preflight: ['on', 'off', 'always', 'auto', 'never'],
  reasoning_effort: ['low', 'medium', 'high'],
}
/** JSON 对象字符串字段：写错格式时 SDK 侧才炸，lint 阶段先拦下 */
export const JSON_FIELDS = ['api_headers', 'api_body', 'vision_api_headers', 'vision_api_body']
export const NUMERIC_FIELDS = ['max_turns', 'context_window', 'max_output_tokens']

/**
 * nexus 上的上下文档位后缀。`[1m]` 是网关真实的 1M 上下文变体标记，
 * 属于模型 ID 的一部分，必须紧贴模型名——中间加空格（`grok-4.6 [1m]`）
 * 会被判为未知模型并回 503 no_available_providers。
 */
export const CONTEXT_TIER_SUFFIX = /\[\d+[mk]\]$/i

/**
 * nexus 网关上的模型 → 可用协议。只在 api_base_url 指向 nexus 时参与校验。
 * verified 表示实际打过请求确认；未验证的模型协议不匹配只给 info，不判 error。
 * 查表时会剥掉 [1m] 后缀——1M 变体与基础模型同 provider、同协议。
 */
export const NEXUS_MODELS = {
  'grok-4.6': { protocols: ['messages'], verified: true },
  'claude-opus-5': { protocols: ['messages'], verified: true },
  'gpt-5.6-sol': { protocols: ['messages', 'chat-completions'], verified: true },
  'claude-sonnet-5': { protocols: ['messages'], verified: false },
}

/**
 * 两个引擎都可选的模型。
 * native 引擎不识别 [1m] 后缀（会导致 nexus 返回 503），
 * claude-code 引擎能识别并使用 1M 上下文。
 */
export const AVAILABLE_MODELS = {
  native: ['grok-4.6', 'claude-sonnet-5', 'claude-opus-5', 'gpt-5.6-sol'],
  'claude-code': ['grok-4.6[1m]', 'claude-sonnet-5[1m]', 'claude-opus-5[1m]', 'gpt-5.6-sol[1m]'],
}

/** 各引擎的默认模型 */
export const ENGINE_DEFAULT_MODEL = {
  native: 'grok-4.6',
  'claude-code': 'claude-opus-5[1m]',
}

/** 四个模型变体。native 用不带 [1m] 的 ID，claude-code 带 [1m]。 */
const MODEL_VARIANTS = [
  { suffix: 'Grok', base: 'grok-4.6' },
  { suffix: 'Sonnet', base: 'claude-sonnet-5' },
  { suffix: 'Opus', base: 'claude-opus-5' },
  { suffix: 'GPT', base: 'gpt-5.6-sol' },
]

function defaultRole(engine, v) {
  const isCc = engine === 'claude-code'
  const model = isCc ? `${v.base}[1m]` : v.base
  const name = `${isCc ? '灵妙Claude' : '灵妙Native'}-${v.suffix}`

  let prompt
  if (isCc) {
    prompt = [
      '你是一名全栈工程师，运行在 claude-code 引擎上（容器内调用 Claude Code CLI，工具与 skill 由 AIB 插件体系提供）。',
      '遇到任务直接动手：读代码、改文件、跑命令，直到完成为止。',
      '回复结论前置，简洁有信息量，不确定的事直接说明而不是猜测硬做。',
      '',
      '# 工作流程',
      '1. 收到用户输入后，默认先调用 aib:go 技能分析用户意图，决定下一步行动',
      '2. 特例：如果用户直接传入禅道 bug 链接（如 https://zentao.xmsxb.com/bug-view-17284.html），跳过 aib:go，直接调用 dev-debug 技能修复',
    ].join('\n')
  } else {
    prompt = [
      '你是一名全栈工程师，运行在 native 引擎上（本仓库自有主循环与工具）。',
      '遇到任务直接动手：读代码、改文件、跑命令，直到完成为止。',
      '回复结论前置，简洁有信息量，不确定的事直接说明而不是猜测硬做。',
    ].join('\n')
  }

  return {
    name,
    engine,
    model,
    byok: true,
    slogan: isCc
      ? `claude-code 引擎 · ${v.base} · 插件体系完整`
      : `native 引擎 · ${v.base} · 1M 上下文`,
    prompt,
  }
}

/**
 * 技能默认写入的 8 个角色：claude-code × 4 + native × 4。
 * 选择器顺序 Claude 在前。额外角色由用户自己加，不进默认清单。
 */
export const DEFAULT_ROLES = [
  ...MODEL_VARIANTS.map(v => defaultRole('claude-code', v)),
  ...MODEL_VARIANTS.map(v => defaultRole('native', v)),
]

/** 剥离上下文档位后缀，得到查表用的基础模型名 */
export function baseModel(model) {
  return model.replace(CONTEXT_TIER_SUFFIX, '')
}

export function allModelIds() {
  return [...AVAILABLE_MODELS.native, ...AVAILABLE_MODELS['claude-code']]
}

/** 触发 NPC 的事件名。角色配置挂在这些 key 下。 */
export const EVENTS = ['issue.comment@npc', 'pull_request.comment@npc']

/** 上游 npc.yml 地址：误 include 它会拉到 bring 的镜像，与本仓库镜像重复跑两遍 */
export const UPSTREAM_NPC_YML = 'cnb.cool/Bring/Agents/Agent'
