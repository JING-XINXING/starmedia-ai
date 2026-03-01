/**
 * LLM 服务 - 集成 MiniMax API
 */

const MINIMAX_API_BASE = 'https://api.minimax.chat/v1'

export interface GenerateParams {
  apiKey: string
  model?: string
  prompt: string
  systemPrompt?: string
  temperature?: number
  maxTokens?: number
}

export interface GenerateResult {
  success: boolean
  content?: string
  error?: string
}

/**
 * 调用 MiniMax API 生成内容
 */
export async function generateWithMinimax(params: GenerateParams): Promise<GenerateResult> {
  const { apiKey, model = 'abab6.5s-chat', prompt, systemPrompt, temperature = 0.7, maxTokens = 4096 } = params

  try {
    const response = await fetch(`${MINIMAX_API_BASE}/text/chatcompletion_v2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
          { role: 'user' as const, content: prompt },
        ],
        temperature,
        max_tokens: maxTokens,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      return {
        success: false,
        error: data.error?.message || `API Error: ${response.status}`,
      }
    }

    const content = data.choices?.[0]?.message?.content
    if (!content) {
      return {
        success: false,
        error: 'No content returned from API',
      }
    }

    return { success: true, content }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * 生成文章
 */
export async function generateArticle(params: {
  apiKey: string
  title: string
  type?: 'article' | 'essay' | 'science'
  length?: 'short' | 'medium' | 'long'
  style?: string
}): Promise<GenerateResult> {
  const { apiKey, title, type = 'article', length = 'medium', style = '专业' } = params

  const lengthMap = {
    short: '800-1000字',
    medium: '1500-2000字',
    long: '3000-4000字',
  }

  const typeMap = {
    article: '自媒体文章',
    essay: '作文/散文',
    science: '科普文章',
  }

  const systemPrompt = `你是一位专业的自媒体内容创作者，擅长撰写各种类型的文章。你的文章结构清晰、语言流畅、观点鲜明。`

  const prompt = `请根据以下主题撰写一篇${typeMap[type]}，要求：
- 字数：${lengthMap[length]}
- 风格：${style}
- 主题：${title}

请按照以下结构撰写：
1. 引人入胜的开头
2. 主体内容（3-5个要点）
3. 有力的结尾

要求内容原创、有价值、逻辑清晰。`

  return generateWithMinimax({ apiKey, prompt, systemPrompt })
}

/**
 * 生成视频脚本
 */
export async function generateScript(params: {
  apiKey: string
  topic: string
  duration?: 'short' | 'medium' | 'long'
  style?: string
}): Promise<GenerateResult> {
  const { apiKey, topic, duration = 'medium', style = '通俗易懂' } = params

  const durationMap = {
    short: '1-2分钟',
    medium: '3-5分钟',
    long: '8-10分钟',
  }

  const systemPrompt = `你是一位专业的视频脚本撰写师，擅长创作吸引人的短视频脚本。你的脚本节奏紧凑、开头抓人、结尾留有悬念。`

  const prompt = `请为以下主题创作一个视频脚本，要求：
- 时长：${durationMap[duration]}
- 风格：${style}
- 主题：${topic}

请按照以下格式撰写：
【标题】
【时长】
【开头】（吸引眼球的 Hook，10-15秒）
【主体】（3-5个部分，每部分有明确的要点）
【结尾】（总结+引导互动）

脚本要求：口语化、易于表达、有画面感。`

  return generateWithMinimax({ apiKey, prompt, systemPrompt })
}

/**
 * 生成标题
 */
export async function generateTitles(params: {
  apiKey: string
  content: string
  count?: number
}): Promise<GenerateResult> {
  const { apiKey, content, count = 5 } = params

  const systemPrompt = `你是一位专业的自媒体标题策划师，擅长创作吸引眼球的标题。你的标题简洁有力、引发好奇、便于传播。`

  const prompt = `请为以下内容生成${count}个吸引人的标题，要求：
- 简洁有力（15-25字）
- 引发好奇或共鸣
- 适合自媒体平台传播

内容摘要：
${content}

请生成标题列表，每个标题单独一行。`

  return generateWithMinimax({ apiKey, prompt, systemPrompt })
}

/**
 * 优化/改写文案
 */
export async function rewriteContent(params: {
  apiKey: string
  content: string
  style?: string
  purpose?: string
}): Promise<GenerateResult> {
  const { apiKey, content, style = '更吸引人', purpose = '自媒体发布' } = params

  const systemPrompt = `你是一位专业的文案改写师，擅长根据不同需求优化文案。`

  const prompt = `请将以下文案进行改写，要求：
- 目标风格：${style}
- 用途：${purpose}
- 保持原意，但更加吸引人

原文：
${content}

请直接输出改写后的文案，不要添加解释。`

  return generateWithMinimax({ apiKey, prompt, systemPrompt })
}
