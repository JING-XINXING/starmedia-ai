/**
 * 发布平台适配器
 */

export type Platform = 'douyin' | 'bilibili' | 'youtube' | 'kuaishou' | 'zhihu' | 'xiaohongshu' | 'weixin' | 'jianshu' | 'csdn'

export interface PublishParams {
  platform: Platform
  title: string
  content: string
  coverImage?: string
  tags?: string[]
  platformCredentials: Record<string, string>
}

export interface PublishResult {
  success: boolean
  platformId?: string
  platformUrl?: string
  error?: string
}

// 平台配置
export const PLATFORM_CONFIG: Record<Platform, {
  name: string
  icon: string
  maxTitleLength: number
  maxContentLength: number
  supportsImages: boolean
  supportsVideo: boolean
  requiresAuth: boolean
}> = {
  douyin: {
    name: '抖音',
    icon: '🎵',
    maxTitleLength: 100,
    maxContentLength: 2000,
    supportsImages: true,
    supportsVideo: true,
    requiresAuth: true,
  },
  bilibili: {
    name: '哔哩哔哩',
    icon: '📺',
    maxTitleLength: 80,
    maxContentLength: 20000,
    supportsImages: true,
    supportsVideo: true,
    requiresAuth: true,
  },
  youtube: {
    name: 'YouTube',
    icon: '▶️',
    maxTitleLength: 100,
    maxContentLength: 5000,
    supportsImages: true,
    supportsVideo: true,
    requiresAuth: true,
  },
  kuaishou: {
    name: '快手',
    icon: '⚡',
    maxTitleLength: 100,
    maxContentLength: 2000,
    supportsImages: true,
    supportsVideo: true,
    requiresAuth: true,
  },
  zhihu: {
    name: '知乎',
    icon: '💬',
    maxTitleLength: 100,
    maxContentLength: 50000,
    supportsImages: true,
    supportsVideo: false,
    requiresAuth: true,
  },
  xiaohongshu: {
    name: '小红书',
    icon: '📕',
    maxTitleLength: 100,
    maxContentLength: 1000,
    supportsImages: true,
    supportsVideo: true,
    requiresAuth: true,
  },
  weixin: {
    name: '微信公众号',
    icon: '💼',
    maxTitleLength: 64,
    maxContentLength: 20000,
    supportsImages: true,
    supportsVideo: false,
    requiresAuth: true,
  },
  jianshu: {
    name: '简书',
    icon: '📝',
    maxTitleLength: 100,
    maxContentLength: 50000,
    supportsImages: true,
    supportsVideo: false,
    requiresAuth: true,
  },
  csdn: {
    name: 'CSDN',
    icon: '💻',
    maxTitleLength: 100,
    maxContentLength: 50000,
    supportsImages: true,
    supportsVideo: false,
    requiresAuth: true,
  },
}

/**
 * 发布到指定平台
 * 注意：这是一个模拟实现，实际需要根据各平台API进行集成
 */
export async function publishToPlatform(params: PublishParams): Promise<PublishResult> {
  const { platform, title, content, platformCredentials } = params

  console.log(`Publishing to ${platform}:`, { title, contentLength: content.length })

  // 模拟API调用延迟
  await new Promise(resolve => setTimeout(resolve, 1000))

  // 验证凭证
  const accessToken = platformCredentials[`${platform}_access_token`]
  if (!accessToken && PLATFORM_CONFIG[platform].requiresAuth) {
    return {
      success: false,
      error: `未配置 ${PLATFORM_CONFIG[platform].name} 的访问令牌`,
    }
  }

  // 模拟发布成功
  // 实际实现需要调用各平台的开放API
  const mockPlatformId = `${platform}_${Date.now()}`
  
  return {
    success: true,
    platformId: mockPlatformId,
    platformUrl: getMockPlatformUrl(platform, mockPlatformId),
  }
}

/**
 * 获取模拟的平台URL
 */
function getMockPlatformUrl(platform: Platform, platformId: string): string {
  const urls: Record<Platform, string> = {
    douyin: `https://www.douyin.com/video/${platformId}`,
    bilibili: `https://www.bilibili.com/video/${platformId}`,
    youtube: `https://youtube.com/watch?v=${platformId}`,
    kuaishou: `https://www.kuaishou.com/short-video/${platformId}`,
    zhihu: `https://www.zhihu.com/question/${platformId}`,
    xiaohongshu: `https://www.xiaohongshu.com/explore/${platformId}`,
    weixin: `https://mp.weixin.qq.com/s/${platformId}`,
    jianshu: `https://www.jianshu.com/p/${platformId}`,
    csdn: `https://blog.csdn.net/blogdev/article/details/${platformId}`,
  }
  return urls[platform]
}

/**
 * 验证平台凭证
 */
export async function validatePlatformCredentials(
  platform: Platform,
  credentials: Record<string, string>
): Promise<{ valid: boolean; error?: string }> {
  const accessToken = credentials[`${platform}_access_token`]
  
  if (!accessToken) {
    return {
      valid: false,
      error: `缺少 ${PLATFORM_CONFIG[platform].name} 的访问令牌`,
    }
  }

  // 实际应该调用平台的验证API
  // 这里简化处理
  return { valid: true }
}

/**
 * 格式化内容以适应平台限制
 */
export function formatContentForPlatform(
  platform: Platform,
  title: string,
  content: string
): { title: string; content: string } {
  const config = PLATFORM_CONFIG[platform]
  
  return {
    title: title.slice(0, config.maxTitleLength),
    content: content.slice(0, config.maxContentLength),
  }
}
