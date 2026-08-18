import { NextRequest } from 'next/server'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'

/**
 * 从 HTML 中提取纯文本内容
 */
function extractTextFromHtml(html: string): { title: string; content: string; description: string } {
    // 提取 title
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
    const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : ''

    // 提取 meta description
    const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*?)["']/i)
        || html.match(/<meta[^>]+content=["']([^"']*?)["'][^>]+name=["']description["']/i)
    const description = descMatch ? descMatch[1].trim() : ''

    // 移除不需要的标签
    let text = html
        // 移除 script / style / noscript
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, '')
        .replace(/<nav[\s\S]*?<\/nav>/gi, '')
        .replace(/<footer[\s\S]*?<\/footer>/gi, '')
        .replace(/<header[\s\S]*?<\/header>/gi, '')
        // 保留段落结构
        .replace(/<\/?(p|div|br|li|h[1-6]|tr|blockquote|article|section)[^>]*>/gi, '\n')
        // 移除所有 HTML 标签
        .replace(/<[^>]+>/g, '')
        // 解码 HTML 实体
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code)))
        // 清理空白
        .replace(/[ \t]+/g, ' ')
        .replace(/\n\s*\n/g, '\n\n')
        .trim()

    return { title, content: text, description }
}

// POST /api/article/parse-url - 解析网址内容
export async function POST(request: NextRequest) {
    try {
        const token = request.headers.get('authorization')?.replace('Bearer ', '')
        if (!token) return unauthorizedResponse()

        const decoded = verifyToken(token)
        if (!decoded) return unauthorizedResponse()

        const { url } = await request.json()

        if (!url) {
            return errorResponse('请输入网址', 400)
        }

        // 验证 URL 格式
        let parsedUrl: URL
        try {
            parsedUrl = new URL(url)
            if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
                return errorResponse('仅支持 HTTP/HTTPS 协议的网址', 400)
            }
        } catch {
            return errorResponse('无效的网址格式', 400)
        }

        // 抓取网页内容
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 15000) // 15s 超时

        let response: Response
        try {
            response = await fetch(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
                },
                signal: controller.signal,
                redirect: 'follow',
            })
        } catch (fetchErr) {
            clearTimeout(timeout)
            if (fetchErr instanceof Error && fetchErr.name === 'AbortError') {
                return errorResponse('网页加载超时（15秒），请检查网址是否可访问', 400)
            }
            return errorResponse(`无法访问该网址: ${fetchErr instanceof Error ? fetchErr.message : '网络错误'}`, 400)
        }

        clearTimeout(timeout)

        if (!response.ok) {
            return errorResponse(`网页返回错误 (HTTP ${response.status})`, 400)
        }

        const contentType = response.headers.get('content-type') || ''
        if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
            return errorResponse('该网址不是有效的 HTML 页面', 400)
        }

        const html = await response.text()

        if (!html || html.length < 100) {
            return errorResponse('网页内容为空或太短', 400)
        }

        // 解析 HTML
        const { title, content, description } = extractTextFromHtml(html)

        if (!content || content.length < 50) {
            return errorResponse('无法从网页中提取有效文本内容', 400)
        }

        // 取前 500 字作为摘要
        const summary = content.slice(0, 500) + (content.length > 500 ? '...' : '')

        return successResponse({
            title: title || parsedUrl.hostname,
            description,
            text: content,
            summary,
            metadata: {
                url,
                domain: parsedUrl.hostname,
                charCount: content.length,
                wordCount: content.replace(/\s/g, '').length,
                fetchedAt: new Date().toISOString(),
            },
        })
    } catch (err) {
        console.error('Parse-url error:', err)
        return errorResponse('网址解析服务异常')
    }
}
