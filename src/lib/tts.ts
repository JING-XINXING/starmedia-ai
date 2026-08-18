/**
 * TTS 服务 - 集成 ElevenLabs API
 */

const ELEVENLABS_API_BASE = 'https://api.elevenlabs.io/v1'

export interface TTSParams {
  apiKey: string
  text: string
  voiceId?: string
  model?: string
  stability?: number
  similarityBoost?: number
}

export interface TTSResult {
  success: boolean
  audioUrl?: string
  audioBase64?: string
  duration?: number
  error?: string
}

// 默认音色列表
export const VOICE_OPTIONS = [
  { id: 'rachel', name: 'Rachel', gender: 'female', description: '清澈女声' },
  { id: 'domi', name: 'Domi', gender: 'female', description: '温柔女声' },
  { id: 'bella', name: 'Bella', gender: 'female', description: '活泼女声' },
  { id: 'arnold', name: 'Arnold', gender: 'male', description: '成熟男声' },
  { id: 'adam', name: 'Adam', gender: 'male', description: '自然男声' },
  { id: 'sam', name: 'Sam', gender: 'male', description: '年轻男声' },
]

/**
 * 调用 ElevenLabs API 生成语音
 */
export async function generateSpeech(params: TTSParams): Promise<TTSResult> {
  const { 
    apiKey, 
    text, 
    voiceId = 'rachel', 
    model = 'eleven_multilingual_v2',
    stability = 0.5,
    similarityBoost = 0.75
  } = params

  try {
    const response = await fetch(
      `${ELEVENLABS_API_BASE}/text-to-speech/${voiceId}/stream`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'audio/mpeg',
          'xi-api-key': apiKey,
        },
        body: JSON.stringify({
          text,
          model_id: model,
          voice_settings: {
            stability,
            similarity_boost: similarityBoost,
          },
        }),
      }
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      return {
        success: false,
        error: errorData.detail?.message || `API Error: ${response.status}`,
      }
    }

    // 获取音频数据并转换为 base64
    const arrayBuffer = await response.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const base64 = buffer.toString('base64')
    
    // 返回 base64 编码的音频
    return {
      success: true,
      audioBase64: `data:audio/mpeg;base64,${base64}`,
      duration: Math.ceil(text.length / 15), // 估算时长
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * 获取可用的音色列表
 */
export async function getVoices(apiKey: string): Promise<{ success: boolean; voices?: any[]; error?: string }> {
  try {
    const response = await fetch(`${ELEVENLABS_API_BASE}/voices`, {
      headers: {
        'xi-api-key': apiKey,
      },
    })

    if (!response.ok) {
      return {
        success: false,
        error: `API Error: ${response.status}`,
      }
    }

    const data = await response.json()
    return {
      success: true,
      voices: data.voices,
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * 验证 API Key 是否有效
 */
export async function validateApiKey(apiKey: string): Promise<boolean> {
  try {
    const response = await fetch(`${ELEVENLABS_API_BASE}/voices`, {
      headers: {
        'xi-api-key': apiKey,
      },
    })
    return response.ok
  } catch {
    return false
  }
}
