/**
 * 客户端：每日最多请求一次 POST /api/article/models/sync，避免重复打厂商 API。
 * 策略：本地 localStorage 记录上次成功同步的日历日，与「每日首次登录 / 启动应用」一致。
 */

import { todayLocalYMD } from '@/lib/date'

const STORAGE_KEY = 'llm_catalog_sync_day'

/** 退出登录时可调用，便于切换账号当日重新同步 */
export function clearModelCatalogSyncDay(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

export function getLastClientModelSyncDay(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

/**
 * 若本机日历日尚未成功同步过，则带 Token 拉取并刷新服务端模型缓存。
 */
export async function triggerModelCatalogSyncIfNeeded(token: string): Promise<void> {
  if (typeof window === 'undefined' || !token) return
  const day = todayLocalYMD()
  try {
    if (localStorage.getItem(STORAGE_KEY) === day) return
  } catch {
    // ignore
  }

  try {
    const res = await fetch('/api/article/models/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.ok) {
      try {
        localStorage.setItem(STORAGE_KEY, day)
      } catch {
        // ignore
      }
      // 通知各页面刷新模型列表（避免与首次 fetchProviders 竞态）
      window.dispatchEvent(new Event('llm-catalog-synced'))
    }
  } catch {
    // 网络失败不写入日期，下次进入再试
  }
}
