import { NextRequest } from 'next/server'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'
import { testProviderConnectivity, getProviderEnvStatus, LLM_PROVIDERS } from '@/lib/llm-providers'
import { prisma } from '@/lib/prisma'

// GET /api/article/test-llm - 获取所有厂商的 API Key 配置状态
export async function GET(request: NextRequest) {
    try {
        const token = request.headers.get('authorization')?.replace('Bearer ', '')
        if (!token) return unauthorizedResponse()

        const decoded = verifyToken(token)
        if (!decoded) return unauthorizedResponse()

        // 获取环境变量状态
        const envStatus = getProviderEnvStatus()

        // 获取用户在数据库中配置的 Key
        const userKeys = await prisma.apiKey.findMany({
            where: { userId: decoded.userId, isActive: true },
            select: { provider: true },
        })
        const userKeyProviders = new Set(userKeys.map(k => k.provider))

        const status = LLM_PROVIDERS.map(p => {
            const env = envStatus.find(e => e.id === p.id)
            return {
                id: p.id,
                name: p.name,
                icon: p.icon,
                description: p.description,
                hasEnvKey: env?.hasEnvKey ?? false,
                hasUserKey: userKeyProviders.has(p.id),
                isOllama: p.id === 'ollama',
                envKeyName: env?.envKeyName || '',
                modelsCount: p.models.length,
            }
        })

        return successResponse(status)
    } catch (err) {
        console.error('Test LLM status error:', err)
        return errorResponse('获取 LLM 状态失败')
    }
}

// POST /api/article/test-llm - 测试指定厂商的连通性
export async function POST(request: NextRequest) {
    try {
        const token = request.headers.get('authorization')?.replace('Bearer ', '')
        if (!token) return unauthorizedResponse()

        const decoded = verifyToken(token)
        if (!decoded) return unauthorizedResponse()

        const { providerId } = await request.json()

        if (!providerId) {
            return errorResponse('请指定要测试的模型厂商', 400)
        }

        // 先尝试用户配置的 Key
        let userApiKey = ''
        if (providerId !== 'ollama') {
            const apiKeyRecord = await prisma.apiKey.findFirst({
                where: {
                    userId: decoded.userId,
                    provider: providerId,
                    isActive: true,
                },
            })
            userApiKey = apiKeyRecord?.keyValue || ''
        }

        const result = await testProviderConnectivity(providerId, userApiKey || undefined)

        return successResponse({
            ...result,
            providerId,
            keySource: userApiKey ? 'user' : 'env',
        })
    } catch (err) {
        console.error('Test LLM error:', err)
        return errorResponse('连通性测试失败')
    }
}
