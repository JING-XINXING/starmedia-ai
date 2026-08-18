import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'
import { publishToPlatform, Platform, PLATFORM_CONFIG } from '@/lib/publish'

// POST /api/publish - 发布内容到平台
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

    const { projectId, platforms, title, content, coverImage, tags } = await request.json()

    if (!projectId || !platforms || !title || !content) {
      return errorResponse('Project ID, platforms, title and content are required', 400)
    }

    // 验证项目归属
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId: decoded.userId },
    })

    if (!project) {
      return errorResponse('Project not found', 404)
    }

    // 获取用户选择的平台账号
    const accountsToPublish = await prisma.platformAccount.findMany({
      where: {
        id: { in: platforms },
        userId: decoded.userId,
        isActive: true
      },
    })

    if (accountsToPublish.length === 0) {
      return errorResponse('No active platform accounts found for the selected IDs', 400)
    }

    // 发布到各个平台账号
    const results = []
    for (const account of accountsToPublish) {
      const platformKey = account.platform as Platform
      const config = PLATFORM_CONFIG[platformKey]
      if (!config) {
        results.push({ platform: account.platform, accountName: account.accountName, success: false, error: 'Unknown platform' })
        continue
      }

      // 解析凭证
      let platformCredentials = {}
      try {
        platformCredentials = JSON.parse(account.credentials)
      } catch (e) {
        results.push({ platform: account.platform, accountName: account.accountName, success: false, error: 'Invalid credentials format' })
        continue
      }

      const result = await publishToPlatform({
        platform: platformKey,
        title,
        content,
        coverImage,
        tags,
        platformCredentials,
      })

      // 记录发布结果
      await prisma.publication.create({
        data: {
          projectId,
          platform: platformKey.toUpperCase() as any,
          status: result.success ? 'SUCCESS' : 'FAILED',
          platformId: result.platformId,
          platformUrl: result.platformUrl,
          error: result.error,
          publishedAt: result.success ? new Date() : null,
        },
      })

      results.push({
        platform: platformKey,
        platformName: config.name,
        accountName: account.accountName,
        ...result,
      })
    }

    // 更新项目状态
    const allSuccess = results.every(r => r.success)
    await prisma.project.update({
      where: { id: projectId },
      data: { status: allSuccess ? 'PUBLISHED' : 'COMPLETED' },
    })

    return successResponse({
      results,
      summary: {
        total: results.length,
        success: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
      },
    })
  } catch (err) {
    console.error('Publish error:', err)
    return errorResponse('Publish failed')
  }
}

// GET /api/publish - 获取发布记录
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
    const projectId = searchParams.get('projectId')

    const where: any = {}

    if (projectId) {
      // 获取特定项目的发布记录
      const project = await prisma.project.findFirst({
        where: { id: projectId, userId: decoded.userId },
      })
      if (!project) {
        return errorResponse('Project not found', 404)
      }
      where.projectId = projectId
    } else {
      // 获取用户所有项目的发布记录
      const projects = await prisma.project.findMany({
        where: { userId: decoded.userId },
        select: { id: true },
      })
      where.projectId = { in: projects.map(p => p.id) }
    }

    const publications = await prisma.publication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    return successResponse(publications.map(p => ({
      id: p.id,
      projectId: p.projectId,
      platform: p.platform.toLowerCase(),
      status: p.status.toLowerCase(),
      platformId: p.platformId,
      platformUrl: p.platformUrl,
      error: p.error,
      publishedAt: p.publishedAt?.toISOString(),
      createdAt: p.createdAt.toISOString(),
    })))
  } catch (err) {
    console.error('Failed to fetch publications:', err)
    return errorResponse('Failed to fetch publications')
  }
}
