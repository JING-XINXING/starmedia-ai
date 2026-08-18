import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'

// GET /api/projects/[id] - 获取单个项目
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    if (!token) {
      return unauthorizedResponse()
    }

    const decoded = verifyToken(token)
    if (!decoded) {
      return unauthorizedResponse()
    }

    const { id } = await params

    const project = await prisma.project.findFirst({
      where: {
        id,
        userId: decoded.userId,
      },
    })

    if (!project) {
      return errorResponse('Project not found', 404)
    }

    return successResponse({
      id: project.id,
      title: project.title,
      type: project.type,
      status: project.status,
      content: project.content,
      outline: project.outline,
      description: project.description,
      tags: project.tags,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    })
  } catch (err) {
    console.error('Failed to fetch project:', err)
    return errorResponse('Failed to fetch project')
  }
}
