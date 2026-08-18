import { successResponse } from '@/lib/response'
import { getProvidersPayloadForApi, runStartupModelSyncIfNeededOnce } from '@/lib/llm-model-sync'

// GET /api/article/providers - 获取可用的模型厂商和模型列表（优先使用数据库缓存的同步结果）
export async function GET() {
    // 替代 instrumentation：仅在服务端路由中加载 Prisma/better-sqlite3，避免 Webpack 打包 native 模块报错
    await runStartupModelSyncIfNeededOnce()
    const list = await getProvidersPayloadForApi()
    return successResponse(list)
}
