import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'

// GET /api/assets - 获取用户的素材列表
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
    const type = searchParams.get('type') // IMAGE, VIDEO, AUDIO, TEXT
    const projectId = searchParams.get('projectId')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: any = { userId: decoded.userId }
    if (type) where.type = type
    if (projectId) where.projectId = projectId

    const [assets, total] = await Promise.all([
      prisma.asset.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.asset.count({ where }),
    ])

    return successResponse({
      list: assets.map(a => ({
        id: a.id,
        type: a.type,
        name: a.name,
        url: a.url,
        size: a.size,
        mimeType: a.mimeType,
        projectId: a.projectId,
        createdAt: a.createdAt.toISOString(),
      })),
      total,
      page,
      limit,
    })
  } catch (err) {
    console.error('Failed to fetch assets:', err)
    return errorResponse('Failed to fetch assets')
  }
}

// POST /api/assets - 上传素材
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

    const { name, type, url, size, mimeType, projectId, metadata } = await request.json()

    if (!name || !type || !url) {
      return errorResponse('Name, type and url are required', 400)
    }

    const asset = await prisma.asset.create({
      data: {
        userId: decoded.userId,
        name,
        type,
        url,
        size: size || 0,
        mimeType: mimeType || '',
        projectId: projectId || null,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    })

    return successResponse({
      id: asset.id,
      type: asset.type,
      name: asset.name,
      url: asset.url,
      createdAt: asset.createdAt.toISOString(),
    })
  } catch (err) {
    console.error('Failed to create asset:', err)
    return errorResponse('Failed to create asset')
  }
}

// DELETE /api/assets - 删除素材
export async function DELETE(request: NextRequest) {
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
    const id = searchParams.get('id')

    if (!id) {
      return errorResponse('Asset ID is required', 400)
    }

    const asset = await prisma.asset.findFirst({
      where: { id, userId: decoded.userId },
    })

    if (!asset) {
      return errorResponse('Asset not found', 404)
    }

    await prisma.asset.delete({ where: { id } })

    return successResponse({ message: 'Asset deleted successfully' })
  } catch (err) {
    console.error('Failed to delete asset:', err)
    return errorResponse('Failed to delete asset')
  }
}
