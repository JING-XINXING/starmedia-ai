import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'
import { generateSpeech, VOICE_OPTIONS, TTSParams } from '@/lib/tts'

// POST /api/video/tts - 文字转语音
export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    if (!token) {
      return unauthorizedResponse()
    }

    const decoded = verifyToken(token)
    if (!decoded) {
      return unauthorizedResponse()
    }

    const { type, projectId, params } = await request.json()

    if (!type) {
      return errorResponse('Type is required', 400)
    }

    // TTS - 文字转语音
    if (type === 'tts') {
      const { text, voiceId, model, stability, similarityBoost } = params

      if (!text) {
        return errorResponse('Text is required', 400)
      }

      // 获取用户的 ElevenLabs API Key
      const apiKeyRecord = await prisma.apiKey.findFirst({
        where: {
          userId: decoded.userId,
          provider: 'elevenlabs',
          isActive: true,
        },
      })

      if (!apiKeyRecord) {
        return errorResponse('请先配置 ElevenLabs API Key', 400)
      }

      const ttsParams: TTSParams = {
        apiKey: apiKeyRecord.keyValue,
        text,
        voiceId: voiceId || 'rachel',
        model: model || 'eleven_multilingual_v2',
        stability,
        similarityBoost,
      }

      const result = await generateSpeech(ttsParams)

      if (!result.success) {
        return errorResponse(result.error || 'TTS generation failed')
      }

      // 如果有项目ID，创建素材记录
      if (projectId) {
        await prisma.asset.create({
          data: {
            userId: decoded.userId,
            projectId,
            type: 'AUDIO',
            name: `配音_${Date.now()}.mp3`,
            url: result.audioBase64 || '',
            metadata: JSON.stringify({
              voiceId: ttsParams.voiceId,
              duration: result.duration,
              textLength: text.length,
            }),
          },
        })

        // 创建任务记录
        await prisma.task.create({
          data: {
            userId: decoded.userId,
            projectId,
            type: 'RENDER',
            status: 'COMPLETED',
            progress: 100,
            result: JSON.stringify({ type: 'tts', audioUrl: result.audioBase64 }),
          },
        })
      }

      return successResponse({
        audioBase64: result.audioBase64,
        duration: result.duration,
        voiceId: ttsParams.voiceId,
      })
    }

    return errorResponse('Invalid type', 400)
  } catch (err) {
    console.error('Video API error:', err)
    return errorResponse('Video generation failed')
  }
}

// GET /api/video?action=voices - 获取可用的音色列表
export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    if (!token) {
      return unauthorizedResponse()
    }

    const decoded = verifyToken(token)
    if (!decoded) {
      return unauthorizedResponse()
    }

    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')

    if (action === 'voices') {
      // 返回预设的音色列表
      return successResponse(VOICE_OPTIONS)
    }

    return errorResponse('Invalid action', 400)
  } catch (err) {
    console.error('Video API error:', err)
    return errorResponse('Video API failed')
  }
}
