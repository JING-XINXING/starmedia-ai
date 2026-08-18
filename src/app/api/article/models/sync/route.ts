import { NextRequest } from 'next/server'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'
import { syncLlmModelsFromRemote, getProvidersPayloadForApi } from '@/lib/llm-model-sync'

/**
 * POST /api/article/models/sync
 * 在已登录下全量拉取各厂商模型列表并写入缓存（客户端每日最多触发一次，见 modelCatalogSync）
 */
export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    if (!token) return unauthorizedResponse()

    const decoded = verifyToken(token)
    if (!decoded) return unauthorizedResponse()

    const result = await syncLlmModelsFromRemote(decoded.userId)
    if (!result.ok) {
      return errorResponse(result.error || '模型列表同步失败', 500)
    }

    // 表未创建时 sync 仍返回内存合并结果；已持久化则读库（与 GET 一致）
    const data =
      result.providersPayload ?? (await getProvidersPayloadForApi())
    return successResponse({
      providers: data,
      syncDay: result.syncDay,
      providerErrors: result.providerErrors,
      persisted: result.persisted !== false,
    })
  } catch (err) {
    console.error('Model sync error:', err)
    return errorResponse('模型列表同步异常')
  }
}
