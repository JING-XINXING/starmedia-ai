import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserId } from '@/lib/authMiddleware'
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/response'

// 获取用户的所有项目
export async function GET(request: NextRequest) {
  try {
    const userId = getUserId(request)
    if (!userId) {
      return unauthorizedResponse()
    }

    const projects = await prisma.project.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {
          select: {
            assets: true,
            publications: true,
          },
        },
      },
    })

    return successResponse(projects)
  } catch (error) {
    console.error('Get projects error:', error)
    return errorResponse('Failed to get projects')
  }
}

// 创建新项目
export async function POST(request: NextRequest) {
  try {
    const userId = getUserId(request)
    if (!userId) {
      return unauthorizedResponse()
    }

    const { title, type, description, tags } = await request.json()

    if (!title) {
      return errorResponse('Title is required')
    }

    const project = await prisma.project.create({
      data: {
        userId,
        title,
        type: type || 'ARTICLE',
        description,
        tags,
      },
    })

    return successResponse(project, 201)
  } catch (error) {
    console.error('Create project error:', error)
    return errorResponse('Failed to create project')
  }
}
