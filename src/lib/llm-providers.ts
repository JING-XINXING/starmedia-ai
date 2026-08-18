/**
 * LLM 多模型提供商统一服务
 * 支持: DeepSeek, Qwen, Kimi, ZhiPu, MiniMax, DouBao, Ollama
 * 
 * API Key 优先级:
 * 1. 用户在系统设置中配置的 API Key (数据库存储)
 * 2. .env 文件中配置的全局 API Key (环境变量)
 */

export interface LLMProvider {
  id: string
  name: string
  icon: string
  description: string
  apiBaseUrl: string
  envKeyName: string      // 环境变量名 (API Key)
  envBaseUrlName: string   // 环境变量名 (Base URL)
  models: LLMModel[]
}

export interface LLMModel {
  id: string
  name: string
  description: string
  maxTokens: number
  provider: string
}

export interface LLMGenerateParams {
  provider: string
  model: string
  apiKey: string
  prompt: string
  systemPrompt?: string
  temperature?: number
  maxTokens?: number
  // Ollama 特殊参数
  ollamaBaseUrl?: string
}

export interface LLMGenerateResult {
  success: boolean
  content?: string
  error?: string
  usage?: {
    promptTokens?: number
    completionTokens?: number
    totalTokens?: number
  }
}

// =============== 模型厂商和模型列表定义 ===============

export const LLM_PROVIDERS: LLMProvider[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    icon: '🔮',
    description: '深度求索，国产高性能推理大模型',
    apiBaseUrl: 'https://api.deepseek.com/v1',
    envKeyName: 'DEEPSEEK_API_KEY',
    envBaseUrlName: 'DEEPSEEK_BASE_URL',
    models: [
      {
        id: 'deepseek-chat',
        name: 'DeepSeek-V3',
        description: '最新一代通用对话模型，性能卓越',
        maxTokens: 8192,
        provider: 'deepseek',
      },
      {
        id: 'deepseek-reasoner',
        name: 'DeepSeek-R1',
        description: '深度推理模型，擅长复杂逻辑和数学',
        maxTokens: 8192,
        provider: 'deepseek',
      },
    ],
  },
  {
    id: 'qwen',
    name: '通义千问 (Qwen)',
    icon: '🌐',
    description: '阿里云通义千问，全能型大语言模型',
    apiBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    envKeyName: 'DASHSCOPE_API_KEY',
    envBaseUrlName: 'DASHSCOPE_BASE_URL',
    models: [
      {
        id: 'qwen-max',
        name: 'Qwen-Max',
        description: '千问旗舰模型，超强综合能力',
        maxTokens: 8192,
        provider: 'qwen',
      },
      {
        id: 'qwen-plus',
        name: 'Qwen-Plus',
        description: '增强版千问，性价比首选',
        maxTokens: 8192,
        provider: 'qwen',
      },
      {
        id: 'qwen-turbo',
        name: 'Qwen-Turbo',
        description: '高速版千问，响应速度极快',
        maxTokens: 8192,
        provider: 'qwen',
      },
    ],
  },
  {
    id: 'kimi',
    name: 'Kimi (月之暗面)',
    icon: '🌙',
    description: 'Moonshot AI 月之暗面，超长上下文大模型',
    apiBaseUrl: 'https://api.moonshot.cn/v1',
    envKeyName: 'MOONSHOT_API_KEY',
    envBaseUrlName: 'MOONSHOT_BASE_URL',
    models: [
      {
        id: 'moonshot-v1-auto',
        name: 'Kimi 智能版',
        description: '自动选择最优上下文长度，推荐使用',
        maxTokens: 8192,
        provider: 'kimi',
      },
      {
        id: 'moonshot-v1-128k',
        name: 'Kimi 128K',
        description: '128K超长上下文窗口，处理长文档',
        maxTokens: 8192,
        provider: 'kimi',
      },
      {
        id: 'moonshot-v1-32k',
        name: 'Kimi 32K',
        description: '32K上下文窗口，日常使用',
        maxTokens: 8192,
        provider: 'kimi',
      },
    ],
  },
  {
    id: 'zhipu',
    name: '智谱 (ZhiPu)',
    icon: '🧠',
    description: '智谱AI，GLM系列大语言模型',
    apiBaseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    envKeyName: 'ZhiPu_API_KEY',
    envBaseUrlName: 'ZhiPu_BASE_URL',
    models: [
      {
        id: 'glm-4-plus',
        name: 'GLM-4-Plus',
        description: '智谱旗舰模型，全面超越前代',
        maxTokens: 4096,
        provider: 'zhipu',
      },
      {
        id: 'glm-4-flash',
        name: 'GLM-4-Flash',
        description: '高速轻量模型，免费使用',
        maxTokens: 4096,
        provider: 'zhipu',
      },
      {
        id: 'glm-4-long',
        name: 'GLM-4-Long',
        description: '长文本模型，支持1M上下文',
        maxTokens: 4096,
        provider: 'zhipu',
      },
    ],
  },
  {
    id: 'minimax',
    name: 'MiniMax',
    icon: '✨',
    description: 'MiniMax大模型，擅长中文对话和创作',
    apiBaseUrl: 'https://api.minimaxi.com/v1',
    envKeyName: 'MiniMax_API_KEY',
    envBaseUrlName: 'MiniMax_BASE_URL',
    models: [
      {
        id: 'MiniMax-Text-01',
        name: 'MiniMax-Text-01',
        description: '最新旗舰文本模型，创作能力突出',
        maxTokens: 4096,
        provider: 'minimax',
      },
      {
        id: 'abab6.5s-chat',
        name: 'ABAB 6.5S',
        description: '经典对话模型，稳定可靠',
        maxTokens: 4096,
        provider: 'minimax',
      },
    ],
  },
  {
    id: 'doubao',
    name: '豆包 (DouBao)',
    icon: '🫘',
    description: '字节跳动豆包大模型，火山引擎驱动',
    apiBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    // 方舟控制台常见为 ARK_API_KEY，与 DOUBAO_API_KEY 二选一即可（见 resolveApiKey）
    envKeyName: 'DOUBAO_API_KEY',
    envBaseUrlName: 'DOUBAO_BASE_URL',
    models: [
      {
        id: 'doubao-seed-2-0-pro-260215',
        name: 'Doubao Seed 2.0 Pro',
        description: '豆包旗舰推理模型，多模态输入',
        maxTokens: 8192,
        provider: 'doubao',
      },
      {
        id: 'doubao-1-5-pro-256k-250115',
        name: 'Doubao 1.5 Pro 256K',
        description: '256K超长上下文，日常首选',
        maxTokens: 4096,
        provider: 'doubao',
      },
      {
        id: 'doubao-1-5-lite-32k-250115',
        name: 'Doubao 1.5 Lite 32K',
        description: '轻量高速版，极速响应',
        maxTokens: 4096,
        provider: 'doubao',
      },
    ],
  },
  {
    id: 'ollama',
    name: 'Ollama (本地/云)',
    icon: '🦙',
    description: 'Ollama 本地或云端模型，无需API Key',
    apiBaseUrl: 'http://127.0.0.1:11434/v1',
    envKeyName: '',
    /** 覆盖默认 Ollama OpenAI 兼容地址（避免 localhost 解析到 IPv6 导致连不上） */
    envBaseUrlName: 'OLLAMA_BASE_URL',
    models: [
      {
        id: 'deepseek-v3.2:cloud',
        name: 'DeepSeek V3.2',
        description: 'DeepSeek 最新推理模型 (云)',
        maxTokens: 8192,
        provider: 'ollama',
      },
      {
        id: 'qwen3.5:397b-cloud',
        name: 'Qwen 3.5 397B',
        description: '通义千问 3.5 超大模型 (云)',
        maxTokens: 8192,
        provider: 'ollama',
      },
      {
        id: 'kimi-k2.5:cloud',
        name: 'Kimi K2.5',
        description: '月之暗面 K2.5 模型 (云)',
        maxTokens: 8192,
        provider: 'ollama',
      },
      {
        id: 'glm-5:cloud',
        name: 'GLM-5',
        description: '智谱 GLM-5 模型 (云)',
        maxTokens: 4096,
        provider: 'ollama',
      },
      {
        id: 'gemini-3-flash-preview:cloud',
        name: 'Gemini 3 Flash',
        description: 'Google Gemini 3 Flash (云)',
        maxTokens: 8192,
        provider: 'ollama',
      },
      {
        id: 'qwen3-coder:480b-cloud',
        name: 'Qwen3 Coder 480B',
        description: '通义千问代码模型 (云)',
        maxTokens: 8192,
        provider: 'ollama',
      },
    ],
  },
]

// =============== 便捷查询函数 ===============

export function getProvider(providerId: string): LLMProvider | undefined {
  return LLM_PROVIDERS.find(p => p.id === providerId)
}

export function getModel(providerId: string, modelId: string): LLMModel | undefined {
  const provider = getProvider(providerId)
  return provider?.models.find(m => m.id === modelId)
}

export function getAllModels(): LLMModel[] {
  return LLM_PROVIDERS.flatMap(p => p.models)
}

/**
 * 从环境变量获取指定厂商的 API Key
 */
export function getEnvApiKey(providerId: string): string | null {
  const provider = getProvider(providerId)
  if (!provider || !provider.envKeyName) return null
  const direct = process.env[provider.envKeyName]
  if (direct) return direct
  // 火山方舟：控制台与 curl 示例常用 ARK_API_KEY
  if (providerId === 'doubao' && process.env.ARK_API_KEY) return process.env.ARK_API_KEY
  return null
}

/**
 * 从环境变量获取指定厂商的 Base URL（覆盖默认值）
 */
export function getEnvBaseUrl(providerId: string): string | null {
  const provider = getProvider(providerId)
  if (!provider || !provider.envBaseUrlName) return null
  const direct = process.env[provider.envBaseUrlName]
  if (direct) return direct
  if (providerId === 'doubao' && process.env.ARK_BASE_URL) return process.env.ARK_BASE_URL
  return null
}

/**
 * 获取可用的 API Key（优先用户配置，其次环境变量）
 */
export function resolveApiKey(providerId: string, userApiKey?: string): string | null {
  if (userApiKey) return userApiKey
  return getEnvApiKey(providerId)
}

/**
 * 获取各厂商的环境变量配置状态
 */
export function getProviderEnvStatus(): Array<{
  id: string
  name: string
  icon: string
  hasEnvKey: boolean
  envKeyName: string
}> {
  return LLM_PROVIDERS.filter(p => p.id !== 'ollama').map(p => ({
    id: p.id,
    name: p.name,
    icon: p.icon,
    hasEnvKey:
      !!process.env[p.envKeyName]
      || (p.id === 'doubao' && !!process.env.ARK_API_KEY),
    envKeyName: p.id === 'doubao' ? 'DOUBAO_API_KEY / ARK_API_KEY' : p.envKeyName,
  }))
}

// =============== 统一的 LLM 调用接口 ===============

export async function generateContent(params: LLMGenerateParams): Promise<LLMGenerateResult> {
  const {
    provider,
    model,
    apiKey: rawApiKey,
    prompt,
    systemPrompt,
    temperature = 0.7,
    maxTokens = 4096,
    ollamaBaseUrl,
  } = params

  const providerConfig = getProvider(provider)
  if (!providerConfig) {
    return { success: false, error: `不支持的模型厂商: ${provider}` }
  }

  // 解析 API Key：用户传入 > 环境变量
  const apiKey = resolveApiKey(provider, rawApiKey)

  // Ollama 不需要 API Key
  if (provider !== 'ollama' && !apiKey) {
    return { success: false, error: `请先配置 ${providerConfig.name} 的 API Key（在系统设置中配置 或 在 .env 文件中设置 ${providerConfig.envKeyName}）` }
  }

  try {
    // 环境变量 Base URL 优先于默认值
    const envBaseUrl = getEnvBaseUrl(provider)
    const baseUrl = provider === 'ollama'
      ? (ollamaBaseUrl || envBaseUrl || 'http://127.0.0.1:11434/v1')
      : (envBaseUrl || providerConfig.apiBaseUrl)

    const endpoint = getEndpoint(provider, baseUrl)
    const headers = getHeaders(provider, apiKey || '')
    const body = buildRequestBody(provider, model, prompt, systemPrompt, temperature, maxTokens)

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 60000) // 60 秒超时

    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    clearTimeout(timeout)

    const data = await response.json()

    if (!response.ok) {
      const errorMsg = extractErrorMessage(provider, data, response.status)
      return { success: false, error: errorMsg }
    }

    const content = extractContent(provider, data)
    if (!content) {
      return { success: false, error: '模型未返回有效内容' }
    }

    return {
      success: true,
      content,
      usage: extractUsage(data),
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { success: false, error: `调用 ${providerConfig.name} 超时 (60秒)，请检查网络连接` }
    }
    const msg = error instanceof Error ? error.message : '未知错误'
    return { success: false, error: `调用 ${providerConfig.name} 失败: ${msg}` }
  }
}

/**
 * 测试模型连通性 - 发送一个简单的请求验证 API Key 是否有效
 */
export async function testProviderConnectivity(
  providerId: string,
  apiKey?: string
): Promise<{ success: boolean; latencyMs?: number; error?: string; model?: string }> {
  const providerConfig = getProvider(providerId)
  if (!providerConfig) {
    return { success: false, error: `不支持的模型厂商: ${providerId}` }
  }

  const resolvedKey = resolveApiKey(providerId, apiKey)
  if (providerId !== 'ollama' && !resolvedKey) {
    return { success: false, error: `未找到 ${providerConfig.name} 的 API Key` }
  }

  const testModel = providerConfig.models[0]?.id
  if (!testModel) {
    return { success: false, error: '该厂商没有可用模型' }
  }

  const startTime = Date.now()

  // Ollama 云端推理模型可能先占满较短 max_tokens 的 reasoning，导致 content 为空；略增大上限便于连通性判断
  const result = await generateContent({
    provider: providerId,
    model: testModel,
    apiKey: resolvedKey || '',
    prompt: '回复"OK"两个字母即可，不要输出其他内容。',
    maxTokens: providerId === 'ollama' ? 512 : 200,
    temperature: 0,
  })

  const latencyMs = Date.now() - startTime

  if (result.success) {
    return { success: true, latencyMs, model: testModel }
  }

  return { success: false, error: result.error, latencyMs }
}

// =============== 内部辅助函数 ===============

function getEndpoint(provider: string, baseUrl: string): string {
  switch (provider) {
    case 'minimax':
      return `${baseUrl}/text/chatcompletion_v2`
    default:
      // 大部分厂商都兼容 OpenAI 格式
      return `${baseUrl}/chat/completions`
  }
}

function getHeaders(provider: string, apiKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  switch (provider) {
    case 'zhipu':
      headers['Authorization'] = apiKey  // 智谱使用自定义鉴权
      break
    case 'ollama':
      // 本地一般无需 key；若使用 ollama.com 远程 API 或需鉴权的代理，可设 OLLAMA_API_KEY
      if (process.env.OLLAMA_API_KEY) {
        headers['Authorization'] = `Bearer ${process.env.OLLAMA_API_KEY}`
      }
      break
    default:
      headers['Authorization'] = `Bearer ${apiKey}`
      break
  }

  return headers
}

function buildRequestBody(
  provider: string,
  model: string,
  prompt: string,
  systemPrompt?: string,
  temperature = 0.7,
  maxTokens = 4096,
) {
  const messages = [
    ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
    { role: 'user', content: prompt },
  ]

  return {
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
    stream: false,
  }
}

function extractErrorMessage(provider: string, data: any, status: number): string {
  // 不同厂商的错误格式不同
  return data?.error?.message
    || data?.message
    || data?.detail
    || data?.msg
    || `API 错误 (${status})`
}

/** 解析 OpenAI 兼容的 message.content（string、空串或多段文本 parts） */
function normalizeMessageContent(content: unknown): string | null {
  if (content == null) return null
  if (typeof content === 'string') {
    return content.trim().length > 0 ? content : null
  }
  if (Array.isArray(content)) {
    const parts = content.map((part: unknown) => {
      if (typeof part === 'string') return part
      if (part && typeof part === 'object' && 'text' in (part as object)) {
        const t = (part as { text?: string }).text
        return typeof t === 'string' ? t : ''
      }
      return ''
    })
    const joined = parts.join('').trim()
    return joined.length > 0 ? joined : null
  }
  return null
}

function extractContent(provider: string, data: any): string | null {
  const message = data?.choices?.[0]?.message
  if (!message) return null

  const fromContent = normalizeMessageContent(message.content)
  if (fromContent) return fromContent

  // 推理型模型 (DeepSeek, DouBao Seed, Ollama 云模型) 可能仅有 reasoning / reasoning_content
  if (typeof message.reasoning_content === 'string' && message.reasoning_content.trim().length > 0) {
    return message.reasoning_content
  }
  if (typeof message.reasoning === 'string' && message.reasoning.trim().length > 0) {
    return message.reasoning
  }

  return null
}

function extractUsage(data: any) {
  if (!data?.usage) return undefined
  return {
    promptTokens: data.usage.prompt_tokens,
    completionTokens: data.usage.completion_tokens,
    totalTokens: data.usage.total_tokens,
  }
}
