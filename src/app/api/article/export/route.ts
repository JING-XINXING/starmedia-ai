import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/auth'
import { errorResponse, unauthorizedResponse } from '@/lib/response'

/**
 * Markdown 转 HTML
 */
function markdownToHtml(md: string, title: string): string {
    let html = md
        // 代码块
        .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre style="background:#1e293b;color:#e2e8f0;border-radius:12px;padding:16px;margin:16px 0;overflow-x:auto;font-size:14px;font-family:monospace;"><code>$2</code></pre>')
        // 行内代码
        .replace(/`([^`]+)`/g, '<code style="background:#eef2ff;color:#4338ca;padding:2px 6px;border-radius:4px;font-size:13px;">$1</code>')
        // 图片
        .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" style="max-width:100%;border-radius:12px;margin:16px 0;" />')
        // 链接
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" style="color:#4f46e5;text-decoration:underline;">$1</a>')
        // H3
        .replace(/^### (.+)$/gm, '<h3 style="font-size:18px;font-weight:700;color:#1e293b;margin:24px 0 12px;">$1</h3>')
        // H2
        .replace(/^## (.+)$/gm, '<h2 style="font-size:22px;font-weight:700;color:#0f172a;margin:32px 0 16px;padding-bottom:8px;border-bottom:1px solid #e2e8f0;">$1</h2>')
        // H1
        .replace(/^# (.+)$/gm, '<h1 style="font-size:28px;font-weight:800;color:#0f172a;margin:32px 0 16px;">$1</h1>')
        // 粗体
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        // 斜体
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        // 分隔线
        .replace(/^---$/gm, '<hr style="margin:32px 0;border:none;border-top:1px solid #e2e8f0;" />')
        // 引用
        .replace(/^> (.+)$/gm, '<blockquote style="border-left:4px solid #818cf8;background:#eef2ff;padding:12px 16px;margin:16px 0;border-radius:0 8px 8px 0;color:#334155;font-style:italic;">$1</blockquote>')
        // 无序列表
        .replace(/^- (.+)$/gm, '<li style="margin:4px 0 4px 20px;list-style-type:disc;color:#334155;">$1</li>')
        // 有序列表
        .replace(/^\d+\. (.+)$/gm, '<li style="margin:4px 0 4px 20px;list-style-type:decimal;color:#334155;">$1</li>')
        // 段落
        .replace(/^(?!<[a-z])((?!^\s*$).+)$/gm, '<p style="color:#334155;line-height:1.8;margin:8px 0;">$1</p>')

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans SC", sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 48px 24px;
            background: #fafafa;
            color: #1e293b;
        }
        @media print {
            body { padding: 24px; background: white; }
        }
    </style>
</head>
<body>
    <article>
        ${html}
    </article>
    <footer style="margin-top:48px;padding-top:16px;border-top:1px solid #e2e8f0;text-align:center;color:#94a3b8;font-size:12px;">
        Powered by StarMedia AI · ${new Date().toLocaleDateString('zh-CN')}
    </footer>
</body>
</html>`
}

/**
 * 生成 PDF HTML (用于浏览器打印)
 */
function markdownToPrintableHtml(md: string, title: string): string {
    const html = markdownToHtml(md, title)
    // 添加打印按钮和自动打印脚本
    return html.replace('</body>', `
    <script>
        // 自动触发打印对话框
        window.onload = function() {
            setTimeout(function() { window.print(); }, 500);
        };
    </script>
</body>`)
}

// POST /api/article/export - 导出文章
export async function POST(request: NextRequest) {
    try {
        const token = request.headers.get('authorization')?.replace('Bearer ', '')
        if (!token) return unauthorizedResponse()

        const decoded = verifyToken(token)
        if (!decoded) return unauthorizedResponse()

        const { title, content, format } = await request.json()

        if (!content) {
            return errorResponse('文章内容不能为空', 400)
        }

        const articleTitle = title || '未命名文章'
        const safeFileName = articleTitle.replace(/[/\\?%*:|"<>]/g, '_').slice(0, 50)

        switch (format) {
            case 'markdown':
            case 'md': {
                const mdContent = title ? `# ${title}\n\n${content}` : content
                return new NextResponse(mdContent, {
                    headers: {
                        'Content-Type': 'text/markdown; charset=utf-8',
                        'Content-Disposition': `attachment; filename="${encodeURIComponent(safeFileName)}.md"`,
                    },
                })
            }

            case 'txt': {
                // 去除 Markdown 标记
                const plainText = content
                    .replace(/^#+\s+/gm, '')            // 标题标记
                    .replace(/\*\*(.+?)\*\*/g, '$1')    // 粗体
                    .replace(/\*(.+?)\*/g, '$1')          // 斜体
                    .replace(/`([^`]+)`/g, '$1')          // 行内代码
                    .replace(/```[\s\S]*?```/g, '')       // 代码块
                    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '[图片: $1]')  // 图片
                    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')    // 链接
                    .replace(/^>\s+/gm, '  ')            // 引用
                    .replace(/^[-*]\s+/gm, '• ')         // 列表
                    .replace(/^---$/gm, '————————')     // 分隔线
                    .replace(/\n{3,}/g, '\n\n')          // 压缩空行

                const txtContent = title ? `${title}\n${'='.repeat(title.length)}\n\n${plainText}` : plainText

                return new NextResponse(txtContent, {
                    headers: {
                        'Content-Type': 'text/plain; charset=utf-8',
                        'Content-Disposition': `attachment; filename="${encodeURIComponent(safeFileName)}.txt"`,
                    },
                })
            }

            case 'html': {
                const htmlContent = markdownToHtml(content, articleTitle)
                return new NextResponse(htmlContent, {
                    headers: {
                        'Content-Type': 'text/html; charset=utf-8',
                        'Content-Disposition': `attachment; filename="${encodeURIComponent(safeFileName)}.html"`,
                    },
                })
            }

            case 'pdf': {
                // 通过返回可打印的 HTML，客户端使用浏览器打印功能导出 PDF
                const pdfHtml = markdownToPrintableHtml(content, articleTitle)
                return new NextResponse(pdfHtml, {
                    headers: {
                        'Content-Type': 'text/html; charset=utf-8',
                    },
                })
            }

            default:
                return errorResponse('不支持的导出格式。支持: markdown, txt, html, pdf', 400)
        }
    } catch (err) {
        console.error('Export error:', err)
        return errorResponse('文章导出失败')
    }
}
