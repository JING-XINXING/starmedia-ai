import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'

// GET /api/keys - 获取用户的 API Keys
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

    const keys = await prisma.apiKey.findMany({
      where: { userId: decoded.userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        provider: true,
        isActive: true,
        createdAt: true,
      },
    })

    return successResponse(keys)
  } catch (err) {
    console.error('Failed to fetch keys:', err)
    return errorResponse('Failed to fetch keys')
  }
}

// POST /api/keys - 添加新的 API Key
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

    const { provider, keyValue } = await request.json()

    if (!provider || !keyValue) {
      return errorResponse('Provider and keyValue are required', 400)
    }

    const apiKey = await prisma.apiKey.create({
      data: {
        userId: decoded.userId,
        provider,
        keyValue,
        isActive: true,
      },
    })

    return successResponse({
      id: apiKey.id,
      provider: apiKey.provider,
      isActive: apiKey.isActive,
      createdAt: apiKey.createdAt,
    })
  } catch (err) {
    console.error('Failed to create key:', err)
    return errorResponse('Failed to create key')
  }
}

// DELETE /api/keys - 删除 API Key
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
      return errorResponse('Key ID is required', 400)
    }

    const existingKey = await prisma.apiKey.findFirst({
      where: { id, userId: decoded.userId },
    })

    if (!existingKey) {
      return errorResponse('Key not found', 404)
    }

    await prisma.apiKey.delete({ where: { id } })

    return successResponse({ message: 'Key deleted successfully' })
  } catch (err) {
    console.error('Failed to delete key:', err)
    return errorResponse('Failed to delete key')
  }
}
