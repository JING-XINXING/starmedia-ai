import { NextRequest } from 'next/server'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'
import path from 'path'
import fs from 'fs/promises'

// POST /api/article/upload - 上传图片
export async function POST(request: NextRequest) {
    try {
        const token = request.headers.get('authorization')?.replace('Bearer ', '')
        if (!token) return unauthorizedResponse()

        const decoded = verifyToken(token)
        if (!decoded) return unauthorizedResponse()

        const formData = await request.formData()
        const file = formData.get('file') as File | null

        if (!file) {
            return errorResponse('请选择要上传的文件', 400)
        }

        // 验证文件类型
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
        if (!allowedTypes.includes(file.type)) {
            return errorResponse('仅支持 JPG, PNG, GIF, WebP, SVG 格式的图片', 400)
        }

        // 验证文件大小 (10MB)
        const maxSize = 10 * 1024 * 1024
        if (file.size > maxSize) {
            return errorResponse('图片大小不能超过 10MB', 400)
        }

        // 创建上传目录
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', decoded.userId)
        await fs.mkdir(uploadDir, { recursive: true })

        // 生成唯一文件名
        const ext = file.name.split('.').pop() || 'png'
        const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`
        const filePath = path.join(uploadDir, fileName)

        // 写入文件
        const buffer = Buffer.from(await file.arrayBuffer())
        await fs.writeFile(filePath, buffer)

        // 返回可访问的 URL
        const url = `/uploads/${decoded.userId}/${fileName}`

        return successResponse({
            url,
            name: file.name,
            size: file.size,
            type: file.type,
        })
    } catch (err) {
        console.error('Upload error:', err)
        return errorResponse('图片上传失败')
    }
}
