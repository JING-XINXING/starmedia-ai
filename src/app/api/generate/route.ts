import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'
import { generateArticle, generateScript, generateTitles, rewriteContent } from '@/lib/llm'

// POST /api/generate - 生成内容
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

    if (!type || !params) {
      return errorResponse('Type and params are required', 400)
    }

    // 获取用户的 API Key
    const apiKeyRecord = await prisma.apiKey.findFirst({
      where: { 
        userId: decoded.userId,
        provider: 'minimax',
        isActive: true,
      },
    })

    if (!apiKeyRecord) {
      return errorResponse('请先配置 MiniMax API Key', 400)
    }

    let result

    switch (type) {
      case 'article': {
        result = await generateArticle({
          apiKey: apiKeyRecord.keyValue,
          title: params.title,
          type: params.articleType || 'article',
          length: params.length || 'medium',
          style: params.style || '专业',
        })
        break
      }
      case 'script': {
        result = await generateScript({
          apiKey: apiKeyRecord.keyValue,
          topic: params.topic,
          duration: params.duration || 'medium',
          style: params.style || '通俗易懂',
        })
        break
      }
      case 'titles': {
        result = await generateTitles({
          apiKey: apiKeyRecord.keyValue,
          content: params.content,
          count: params.count || 5,
        })
        break
      }
      case 'rewrite': {
        result = await rewriteContent({
          apiKey: apiKeyRecord.keyValue,
          content: params.content,
          style: params.style || '更吸引人',
          purpose: params.purpose || '自媒体发布',
        })
        break
      }
      default:
        return errorResponse('Invalid generation type', 400)
    }

    if (!result.success) {
      return errorResponse(result.error || 'Generation failed')
    }

    // 如果有项目ID，更新项目内容
    if (projectId) {
      const project = await prisma.project.findFirst({
        where: { id: projectId, userId: decoded.userId },
      })

      if (project) {
        await prisma.project.update({
          where: { id: projectId },
          data: {
            content: result.content,
            status: 'COMPLETED',
          },
        })

        // 创建任务记录
        await prisma.task.create({
          data: {
            userId: decoded.userId,
            projectId,
            type: 'GENERATE',
            status: 'COMPLETED',
            progress: 100,
            result: JSON.stringify({ type, content: result.content }),
          },
        })
      }
    }

    return successResponse({
      content: result.content,
      type,
    })
  } catch (err) {
    console.error('Generation error:', err)
    return errorResponse('Generation failed')
  }
}
