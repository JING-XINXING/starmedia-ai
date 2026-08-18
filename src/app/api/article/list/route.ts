import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'

// GET /api/article/list - 获取用户的文章列表
export async function GET(request: NextRequest) {
    try {
        const token = request.headers.get('authorization')?.replace('Bearer ', '')
        if (!token) return unauthorizedResponse()

        const decoded = verifyToken(token)
        if (!decoded) return unauthorizedResponse()

        const { searchParams } = new URL(request.url)
        const page = parseInt(searchParams.get('page') || '1')
        const pageSize = parseInt(searchParams.get('pageSize') || '20')
        const status = searchParams.get('status') // DRAFT, COMPLETED, PUBLISHED
        const search = searchParams.get('search')

        const where: any = {
            userId: decoded.userId,
            type: 'ARTICLE',
        }

        if (status) {
            where.status = status
        }

        if (search) {
            where.OR = [
                { title: { contains: search } },
                { tags: { contains: search } },
                { description: { contains: search } },
            ]
        }

        const [articles, total] = await Promise.all([
            prisma.project.findMany({
                where,
                orderBy: { updatedAt: 'desc' },
                skip: (page - 1) * pageSize,
                take: pageSize,
                select: {
                    id: true,
                    title: true,
                    status: true,
                    description: true,
                    tags: true,
                    content: true,
                    createdAt: true,
                    updatedAt: true,
                },
            }),
            prisma.project.count({ where }),
        ])

        // 为每篇文章生成摘要（取前 150 字）
        const articlesWithSummary = articles.map(a => ({
            ...a,
            summary: a.content
                ? a.content.replace(/^#+\s+/gm, '').replace(/\*\*/g, '').replace(/[#*`>\-]/g, '').slice(0, 150) + (a.content.length > 150 ? '...' : '')
                : '',
            wordCount: a.content ? a.content.replace(/\s/g, '').length : 0,
            createdAt: a.createdAt.toISOString(),
            updatedAt: a.updatedAt.toISOString(),
        }))

        return successResponse({
            articles: articlesWithSummary,
            pagination: {
                page,
                pageSize,
                total,
                totalPages: Math.ceil(total / pageSize),
            },
        })
    } catch (err) {
        console.error('Article list error:', err)
        return errorResponse('获取文章列表失败')
    }
}

// DELETE /api/article/list - 删除文章
export async function DELETE(request: NextRequest) {
    try {
        const token = request.headers.get('authorization')?.replace('Bearer ', '')
        if (!token) return unauthorizedResponse()

        const decoded = verifyToken(token)
        if (!decoded) return unauthorizedResponse()

        const { id } = await request.json()

        if (!id) {
            return errorResponse('请指定要删除的文章 ID', 400)
        }

        const article = await prisma.project.findFirst({
            where: { id, userId: decoded.userId, type: 'ARTICLE' },
        })

        if (!article) {
            return errorResponse('文章不存在', 404)
        }

        await prisma.project.delete({ where: { id } })

        return successResponse({ deleted: true })
    } catch (err) {
        console.error('Article delete error:', err)
        return errorResponse('删除文章失败')
    }
}
