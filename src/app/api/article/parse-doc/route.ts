import { NextRequest } from 'next/server'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'

// POST /api/article/parse-doc - 上传并解析文档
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

        // 支持的文件类型
        const supportedTypes: Record<string, string[]> = {
            'application/pdf': ['pdf'],
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
            'text/plain': ['txt'],
            'text/markdown': ['md'],
            'text/csv': ['csv'],
        }

        const ext = file.name.split('.').pop()?.toLowerCase() || ''
        const isSupported = Object.entries(supportedTypes).some(
            ([mime, exts]) => file.type === mime || exts.includes(ext)
        )

        if (!isSupported) {
            return errorResponse('仅支持 PDF, DOCX, TXT, MD, CSV 格式的文件', 400)
        }

        // 验证文件大小 (20MB)
        const maxSize = 20 * 1024 * 1024
        if (file.size > maxSize) {
            return errorResponse('文件大小不能超过 20MB', 400)
        }

        const buffer = Buffer.from(await file.arrayBuffer())
        let parsedText = ''
        let metadata: Record<string, any> = {
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type || ext,
        }

        try {
            if (ext === 'pdf' || file.type === 'application/pdf') {
                // 解析 PDF
                const pdfModule = await import('pdf-parse')
                const pdfParse = (pdfModule as any).default || pdfModule
                const pdfData = await pdfParse(buffer)
                parsedText = pdfData.text
                metadata.pageCount = pdfData.numpages
                metadata.info = pdfData.info
            } else if (ext === 'docx' || file.type.includes('wordprocessingml')) {
                // 解析 DOCX
                const mammoth = await import('mammoth')
                const result = await mammoth.extractRawText({ buffer })
                parsedText = result.value
                if (result.messages && result.messages.length > 0) {
                    metadata.warnings = result.messages.map(m => m.message)
                }
            } else if (['txt', 'md', 'csv'].includes(ext)) {
                // 纯文本直接读取
                parsedText = buffer.toString('utf-8')
            } else {
                return errorResponse('无法解析该文件格式', 400)
            }
        } catch (parseErr) {
            console.error('Document parse error:', parseErr)
            return errorResponse(`文件解析失败: ${parseErr instanceof Error ? parseErr.message : '未知错误'}`)
        }

        if (!parsedText.trim()) {
            return errorResponse('文件内容为空或无法提取文本', 400)
        }

        // 清理文本
        parsedText = parsedText
            .replace(/\r\n/g, '\n')          // 统一换行符
            .replace(/\n{3,}/g, '\n\n')      // 压缩多余空行
            .replace(/[ \t]{2,}/g, ' ')       // 压缩多余空格
            .trim()

        metadata.charCount = parsedText.length
        metadata.wordCount = parsedText.replace(/\s/g, '').length

        // 提取摘要（取前 500 字）
        const summary = parsedText.slice(0, 500) + (parsedText.length > 500 ? '...' : '')

        return successResponse({
            text: parsedText,
            summary,
            metadata,
        })
    } catch (err) {
        console.error('Parse-doc error:', err)
        return errorResponse('文档解析服务异常')
    }
}
