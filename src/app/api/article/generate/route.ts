import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'
import { generateContent, getProvider, resolveApiKey } from '@/lib/llm-providers'

// POST /api/article/generate - 用 AI 生成文章
export async function POST(request: NextRequest) {
    try {
        const token = request.headers.get('authorization')?.replace('Bearer ', '')
        if (!token) return unauthorizedResponse()

        const decoded = verifyToken(token)
        if (!decoded) return unauthorizedResponse()

        const {
            provider,     // 模型厂商 ID
            model,        // 模型 ID
            description,  // 用户的自然语言描述/需求
            projectId,    // 可选：关联项目
            sourceContent, // 可选：参考素材内容（来自文档解析或网址解析）
            sourceType,    // 可选：素材来源类型 'document' | 'url' | undefined
        } = await request.json()

        if (!provider || !model || !description) {
            return errorResponse('请选择模型并输入文章需求描述', 400)
        }

        // 获取 API Key 的优先级：用户数据库 > 环境变量
        let userApiKey = ''
        if (provider !== 'ollama') {
            const apiKeyRecord = await prisma.apiKey.findFirst({
                where: {
                    userId: decoded.userId,
                    provider: provider,
                    isActive: true,
                },
            })
            userApiKey = apiKeyRecord?.keyValue || ''
        }

        // 使用 resolveApiKey 解析最终 API Key
        const apiKey = resolveApiKey(provider, userApiKey)

        if (provider !== 'ollama' && !apiKey) {
            const providerConfig = getProvider(provider)
            const envHint =
                provider === 'doubao'
                    ? 'DOUBAO_API_KEY 或 ARK_API_KEY'
                    : providerConfig?.envKeyName || 'API_KEY'
            return errorResponse(
                `未找到 ${providerConfig?.name || provider} 的 API Key。\n请在「系统设置」中配置，或在 .env 文件中设置 ${envHint}`,
                400
            )
        }

        // 构建 system prompt
        let systemPrompt = `你是一位资深的自媒体内容创作专家，擅长根据用户需求撰写高质量的文章。

你的创作原则：
1. 文章结构清晰，逻辑严密
2. 语言生动流畅，富有感染力
3. 观点鲜明，有据可依
4. 适合自媒体平台传播

请使用 Markdown 格式输出文章内容，包含以下元素：
- 使用 # 标题层级来组织结构
- 使用 **粗体** 和 *斜体* 来强调重点
- 适当使用 > 引用块来突出关键信息
- 使用有序和无序列表来条理化内容
- 在合适位置使用 --- 分隔线

直接输出文章内容，不需要额外的解释或说明。`

        // 构建 user prompt
        let prompt = ''

        if (sourceContent && sourceType === 'document') {
            // 基于文档内容生成
            prompt = `请根据以下文档内容和用户的创作需求，撰写一篇高质量的博客文章。

## 用户需求
${description}

## 参考文档内容
${sourceContent.slice(0, 12000)}

要求：
- 使用 Markdown 格式
- 提取文档核心要点并重新组织
- 用通俗易懂的语言改写
- 确保内容完整且有深度
- 适合在自媒体平台发布`
        } else if (sourceContent && sourceType === 'url') {
            // 基于网页内容生成
            prompt = `请根据以下网页内容和用户的创作需求，撰写一篇高质量的博客文章。

## 用户需求
${description}

## 网页内容
${sourceContent.slice(0, 12000)}

要求：
- 使用 Markdown 格式
- 提取网页核心信息并加入自己的分析和观点
- 不要简单复制，而是重新创作
- 确保内容有新意和深度
- 适合在自媒体平台发布`
        } else {
            // 普通创作
            prompt = `请根据以下需求创作一篇高质量文章：

${description}

要求：
- 使用 Markdown 格式
- 内容完整且有深度
- 适合在自媒体平台发布
- 语言简洁有力、引人入胜`
        }

        const result = await generateContent({
            provider,
            model,
            apiKey: apiKey || '',
            prompt,
            systemPrompt,
            temperature: 0.75,
            maxTokens: 6144,
        })

        if (!result.success) {
            return errorResponse(result.error || '文章生成失败')
        }

        // 如果关联项目，更新项目内容
        if (projectId) {
            const project = await prisma.project.findFirst({
                where: { id: projectId, userId: decoded.userId },
            })

            if (project) {
                await prisma.project.update({
                    where: { id: projectId },
                    data: {
                        content: result.content,
                        status: 'COMPLETED',
                    },
                })

                await prisma.task.create({
                    data: {
                        userId: decoded.userId,
                        projectId,
                        type: 'GENERATE',
                        status: 'COMPLETED',
                        progress: 100,
                        result: JSON.stringify({ type: 'article', content: result.content }),
                    },
                })
            }
        }

        return successResponse({
            content: result.content,
            usage: result.usage,
        })
    } catch (err) {
        console.error('Article generation error:', err)
        return errorResponse('文章生成服务异常')
    }
}
