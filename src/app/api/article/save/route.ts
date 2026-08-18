import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'

// POST /api/article/save - 保存/创建文章项目
export async function POST(request: NextRequest) {
    try {
        const token = request.headers.get('authorization')?.replace('Bearer ', '')
        if (!token) return unauthorizedResponse()

        const decoded = verifyToken(token)
        if (!decoded) return unauthorizedResponse()

        const {
            id,           // 如果存在则为更新，否则新建
            title,
            content,      // Markdown 内容
            description,
            tags,
        } = await request.json()

        if (!title && !id) {
            return errorResponse('标题不能为空', 400)
        }

        if (id) {
            // 更新已有项目
            const existing = await prisma.project.findFirst({
                where: { id, userId: decoded.userId },
            })

            if (!existing) {
                return errorResponse('项目不存在', 404)
            }

            const updated = await prisma.project.update({
                where: { id },
                data: {
                    ...(title && { title }),
                    ...(content !== undefined && { content }),
                    ...(description !== undefined && { description }),
                    ...(tags !== undefined && { tags }),
                    status: content ? 'COMPLETED' : existing.status,
                },
            })

            return successResponse({
                id: updated.id,
                title: updated.title,
                type: updated.type,
                status: updated.status,
                content: updated.content,
                description: updated.description,
                tags: updated.tags,
                createdAt: updated.createdAt.toISOString(),
                updatedAt: updated.updatedAt.toISOString(),
            })
        } else {
            // 创建新项目
            const project = await prisma.project.create({
                data: {
                    userId: decoded.userId,
                    title: title || '未命名文章',
                    type: 'ARTICLE',
                    content: content || '',
                    description: description || '',
                    tags: tags || '',
                    status: content ? 'COMPLETED' : 'DRAFT',
                },
            })

            return successResponse({
                id: project.id,
                title: project.title,
                type: project.type,
                status: project.status,
                content: project.content,
                description: project.description,
                tags: project.tags,
                createdAt: project.createdAt.toISOString(),
                updatedAt: project.updatedAt.toISOString(),
            }, 201)
        }
    } catch (err) {
        console.error('Article save error:', err)
        return errorResponse('保存文章失败')
    }
}
