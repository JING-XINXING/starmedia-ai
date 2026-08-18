/**
 * 从各厂商 API 拉取模型列表，与静态 LLM_PROVIDERS 合并后写入 LlmModelCatalog。
 * - 服务端启动：仅使用环境变量中的 Key（见 runStartupModelSyncIfNeeded）
 * - 用户登录后 / Dashboard：带 JWT，合并用户在设置中保存的 Key
 */

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import {
  LLM_PROVIDERS,
  type LLMModel,
  type LLMProvider,
  resolveApiKey,
  getEnvBaseUrl,
} from '@/lib/llm-providers'
import { todayLocalYMD } from '@/lib/date'

/** 同一进程内「表不存在」只告警一次，避免刷屏 */
let warnedMissingCatalogTable = false
function warnMissingCatalogTableOnce(): void {
  if (warnedMissingCatalogTable) return
  warnedMissingCatalogTable = true
  console.warn('[llm-model-sync] 表 llm_model_catalog 不存在，请执行: npx prisma db push')
}

/** 与 GET /api/article/providers 返回的单条结构一致 */
export type ProviderPayload = {
  id: string
  name: string
  icon: string
  description: string
  models: { id: string; name: string; description: string; maxTokens: number }[]
}

function mapProvidersToPayload(providers: LLMProvider[]): ProviderPayload[] {
  return providers.map((p) => ({
    id: p.id,
    name: p.name,
    icon: p.icon,
    description: p.description,
    models: p.models.map((m) => ({
      id: m.id,
      name: m.name,
      description: m.description,
      maxTokens: m.maxTokens,
    })),
  }))
}

/** 从数据库读取；无记录或解析失败时回退静态列表 */
export async function getProvidersPayloadForApi(): Promise<ProviderPayload[]> {
  try {
    const row = await prisma.llmModelCatalog.findUnique({ where: { id: 'default' } })
    if (row?.payload) {
      const parsed = JSON.parse(row.payload) as ProviderPayload[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2021') {
      warnMissingCatalogTableOnce()
    }
  }
  return mapProvidersToPayload(LLM_PROVIDERS)
}

async function getUserDbKey(userId: string | null, providerId: string): Promise<string | null> {
  if (!userId) return null
  const rec = await prisma.apiKey.findFirst({
    where: { userId, provider: providerId, isActive: true },
  })
  return rec?.keyValue ?? null
}

/**
 * OpenAI 兼容 GET /v1/models（或 baseUrl 已含 /v1 时的 /models）
 */
async function fetchOpenAiCompatibleModels(
  providerId: string,
  baseUrl: string,
  apiKey: string,
): Promise<LLMModel[] | null> {
  const root = baseUrl.replace(/\/$/, '')
  const url = `${root}/models`
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (providerId === 'zhipu') {
    headers['Authorization'] = apiKey
  } else {
    headers['Authorization'] = `Bearer ${apiKey}`
  }
  try {
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(18_000),
    })
    if (!res.ok) return null
    const data = (await res.json()) as { data?: Array<{ id?: string; owned_by?: string }> }
    const items = Array.isArray(data?.data) ? data.data : []
    if (items.length === 0) return null
    return items
      .map((row) => {
        const id = row.id
        if (!id) return null
        return {
          id,
          name: id,
          description: row.owned_by ? `API 返回 · ${row.owned_by}` : '来自厂商模型列表 API',
          maxTokens: 8192,
          provider: providerId,
        } satisfies LLMModel
      })
      .filter((x): x is LLMModel => x !== null)
  } catch {
    return null
  }
}

/** Ollama GET /api/tags（非 OpenAI 路径） */
async function fetchOllamaTagModels(): Promise<LLMModel[] | null> {
  const envBase = process.env.OLLAMA_BASE_URL?.replace(/\/v1\/?$/i, '') || 'http://127.0.0.1:11434'
  const root = envBase.replace(/\/$/, '')
  const url = `${root}/api/tags`
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8_000) })
    if (!res.ok) return null
    const data = (await res.json()) as { models?: Array<{ name: string }> }
    const models = data?.models ?? []
    if (models.length === 0) return null
    return models.map((m) => ({
      id: m.name,
      name: m.name,
      description: '本机 / 当前 Ollama 已安装模型',
      maxTokens: 8192,
      provider: 'ollama',
    }))
  } catch {
    return null
  }
}

/** 远程与静态合并：保留静态里已有 id 的名称与说明；补充 API 多出的模型 */
function mergeRemoteWithStatic(
  providerId: string,
  remote: LLMModel[] | null,
  staticP: LLMProvider,
): LLMModel[] {
  if (!remote || remote.length === 0) return [...staticP.models]

  const staticById = new Map(staticP.models.map((m) => [m.id, m]))
  const seen = new Set<string>()
  const merged: LLMModel[] = []

  for (const r of remote) {
    const s = staticById.get(r.id)
    merged.push({
      id: r.id,
      name: s?.name ?? r.name ?? r.id,
      description: s?.description ?? r.description,
      maxTokens: s?.maxTokens ?? r.maxTokens ?? 4096,
      provider: providerId,
    })
    seen.add(r.id)
  }
  // 静态有而 API 未返回的条目仍保留（兼容旧模型名）
  for (const m of staticP.models) {
    if (!seen.has(m.id)) merged.push(m)
  }

  merged.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
  return merged
}

export type SyncResult = {
  ok: boolean
  syncDay: string
  error?: string
  providerErrors?: Record<string, string>
  /** 未能写入 DB（如表未创建）时仍返回本次远程合并结果 */
  providersPayload?: ProviderPayload[]
  /** 是否已写入 llm_model_catalog */
  persisted?: boolean
}

/**
 * 拉取全部厂商模型并写入数据库。
 * @param userId 为 null 时仅使用环境变量 Key（用于进程启动）
 */
export async function syncLlmModelsFromRemote(userId: string | null): Promise<SyncResult> {
  const syncDay = todayLocalYMD()
  const providerErrors: Record<string, string> = {}
  const mergedProviders: LLMProvider[] = []

  for (const sp of LLM_PROVIDERS) {
    try {
      const dbKey = await getUserDbKey(userId, sp.id)
      const resolved = resolveApiKey(sp.id, dbKey ?? undefined)

      let remote: LLMModel[] | null = null
      if (sp.id === 'ollama') {
        remote = await fetchOllamaTagModels()
      } else if (resolved) {
        const base = getEnvBaseUrl(sp.id) || sp.apiBaseUrl
        remote = await fetchOpenAiCompatibleModels(sp.id, base, resolved)
      }

      if (remote === null && sp.id !== 'ollama' && !resolved) {
        providerErrors[sp.id] = '未配置 API Key，使用内置列表'
      }

      const models = mergeRemoteWithStatic(sp.id, remote, sp)
      mergedProviders.push({ ...sp, models })
    } catch (e) {
      providerErrors[sp.id] = e instanceof Error ? e.message : 'unknown'
      mergedProviders.push({ ...sp, models: [...sp.models] })
    }
  }

  const payload = mapProvidersToPayload(mergedProviders)
  try {
    await prisma.llmModelCatalog.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        payload: JSON.stringify(payload),
        syncDay,
      },
      update: {
        payload: JSON.stringify(payload),
        syncDay,
      },
    })
    return { ok: true, syncDay, providerErrors, persisted: true }
  } catch (e) {
    // 表未迁移时仍返回本次拉取结果，避免 POST /sync 500
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2021') {
      warnMissingCatalogTableOnce()
      return {
        ok: true,
        syncDay,
        providerErrors,
        providersPayload: payload,
        persisted: false,
      }
    }
    return {
      ok: false,
      syncDay,
      error: e instanceof Error ? e.message : '写入模型缓存失败',
      providerErrors,
    }
  }
}

/**
 * 若本自然日尚未同步，则用环境变量 Key 拉取一次（不依赖用户登录）。
 * 注意：不在 instrumentation 中调用（Webpack 会错误打包 better-sqlite3），
 * 改由首次 GET /api/article/providers 时触发一次（见 runStartupModelSyncIfNeededOnce）。
 */
export async function runStartupModelSyncIfNeeded(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const day = todayLocalYMD()
  try {
    const row = await prisma.llmModelCatalog.findUnique({ where: { id: 'default' } })
    if (row?.syncDay === day) return
    await syncLlmModelsFromRemote(null)
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2021') {
      warnMissingCatalogTableOnce()
      return
    }
    console.error('[llm-model-sync] startup sync failed:', e)
  }
}

/** 每个 Node 进程内最多触发一次「环境变量 Key」启动同步，避免重复打厂商 API */
let startupSyncOnceDone = false

export async function runStartupModelSyncIfNeededOnce(): Promise<void> {
  if (startupSyncOnceDone) return
  startupSyncOnceDone = true
  await runStartupModelSyncIfNeeded()
}
