import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'

// 各平台需要的凭证字段配置
export const PLATFORM_CREDENTIALS_SCHEMA: Record<string, { key: string; label: string; required: boolean; placeholder: string }[]> = {
  douyin: [
    { key: 'client_key', label: 'Client Key', required: true, placeholder: '抖音开放平台 Client Key' },
    { key: 'client_secret', label: 'Client Secret', required: true, placeholder: '抖音开放平台 Client Secret' },
    { key: 'access_token', label: 'Access Token', required: false, placeholder: '授权获取的 Access Token' },
  ],
  bilibili: [
    { key: 'access_key', label: 'Access Key', required: true, placeholder: 'B站开放平台 Access Key' },
    { key: 'secret_key', label: 'Secret Key', required: true, placeholder: 'B站开放平台 Secret Key' },
    { key: 'cookie', label: 'Cookie (SESSDATA)', required: false, placeholder: '浏览器Cookie中的SESSDATA' },
  ],
  youtube: [
    { key: 'client_id', label: 'Client ID', required: true, placeholder: 'Google Cloud Client ID' },
    { key: 'client_secret', label: 'Client Secret', required: true, placeholder: 'Google Cloud Client Secret' },
    { key: 'refresh_token', label: 'Refresh Token', required: false, placeholder: '授权获取的 Refresh Token' },
  ],
  kuaishou: [
    { key: 'client_id', label: 'Client ID', required: true, placeholder: '快手开放平台 Client ID' },
    { key: 'client_secret', label: 'Client Secret', required: true, placeholder: '快手开放平台 Client Secret' },
    { key: 'access_token', label: 'Access Token', required: false, placeholder: '授权获取的 Access Token' },
  ],
  zhihu: [
    { key: 'cookie', label: 'Cookie', required: true, placeholder: '知乎Cookie (zh_fed)' },
    { key: 'authorization', label: 'Authorization', required: false, placeholder: 'Bearer token' },
  ],
  xiaohongshu: [
    { key: 'cookie', label: 'Cookie', required: true, placeholder: '小红书Cookie' },
    { key: 'web_id', label: 'Web ID', required: true, placeholder: '小红书Web ID' },
  ],
  weixin: [
    { key: 'appid', label: 'AppID', required: true, placeholder: '微信公众号 AppID' },
    { key: 'secret', label: 'AppSecret', required: true, placeholder: '微信公众号 AppSecret' },
    { key: 'access_token', label: 'Access Token', required: false, placeholder: '授权获取的 Access Token' },
  ],
  jianshu: [
    { key: 'cookie', label: 'Cookie', required: true, placeholder: '简书Cookie' },
  ],
  csdn: [
    { key: 'cookie', label: 'Cookie', required: true, placeholder: 'CSDN Cookie' },
  ],
}

// GET /api/platforms - 获取用户配置的平台账号列表
export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    if (!token) {
      return unauthorizedResponse()
    }

    const decoded = verifyToken(token)
    if (!decoded) {
      return unauthorizedResponse()
    }

    const platformAccounts = await prisma.platformAccount.findMany({
      where: { userId: decoded.userId },
      orderBy: { createdAt: 'desc' },
    })

    // 返回平台配置信息和账号列表
    const platforms = Object.entries(PLATFORM_CREDENTIALS_SCHEMA).map(([platform, fields]) => {
      const accounts = platformAccounts.filter(p => p.platform === platform)
      return {
        platform,
        name: getPlatformName(platform),
        icon: getPlatformIcon(platform),
        configured: accounts.length > 0,
        accounts: accounts.map(account => ({
          id: account.id,
          accountName: account.accountName || null,
          isActive: account.isActive,
          expiresAt: account.expiresAt || null,
        })),
        credentialFields: fields,
      }
    })

    return successResponse(platforms)
  } catch (err) {
    console.error('Get platforms error:', err)
    return errorResponse('获取平台列表失败')
  }
}

// POST /api/platforms - 添加/更新平台账号配置
export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    if (!token) {
      return unauthorizedResponse()
    }

    const decoded = verifyToken(token)
    if (!decoded) {
      return unauthorizedResponse()
    }

    const { id, platform, accountName, credentials, isActive } = await request.json()

    if (!platform || !credentials) {
      return errorResponse('平台和凭证不能为空', 400)
    }

    // 验证平台是否支持
    if (!PLATFORM_CREDENTIALS_SCHEMA[platform]) {
      return errorResponse('不支持的平台', 400)
    }

    // 验证必填字段
    const requiredFields = PLATFORM_CREDENTIALS_SCHEMA[platform]
      .filter(f => f.required)
      .map(f => f.key)

    for (const field of requiredFields) {
      if (!credentials[field]) {
        return errorResponse(`缺少必填字段: ${field}`, 400)
      }
    }

    // 存储凭证（实际应该加密）
    const credentialsJson = JSON.stringify(credentials)

    let platformAccount;

    if (id) {
      // 更新现有账号
      platformAccount = await prisma.platformAccount.update({
        where: { id, userId: decoded.userId },
        data: {
          accountName: accountName || null,
          credentials: credentialsJson,
          isActive: isActive !== undefined ? isActive : true,
        },
      })
    } else {
      // 创建新账号
      platformAccount = await prisma.platformAccount.create({
        data: {
          userId: decoded.userId,
          platform,
          accountName: accountName || null,
          credentials: credentialsJson,
          isActive: isActive !== undefined ? isActive : true,
        },
      })
    }

    return successResponse({
      id: platformAccount.id,
      platform: platformAccount.platform,
      accountName: platformAccount.accountName,
      isActive: platformAccount.isActive,
    })
  } catch (err) {
    console.error('Save platform error:', err)
    return errorResponse('保存平台配置失败')
  }
}

// DELETE /api/platforms - 删除平台账号配置
export async function DELETE(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    if (!token) {
      return unauthorizedResponse()
    }

    const decoded = verifyToken(token)
    if (!decoded) {
      return unauthorizedResponse()
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return errorResponse('账号ID不能为空', 400)
    }

    await prisma.platformAccount.deleteMany({
      where: {
        userId: decoded.userId,
        id,
      },
    })

    return successResponse({ message: '删除成功' })
  } catch (err) {
    console.error('Delete platform error:', err)
    return errorResponse('删除平台配置失败')
  }
}

function getPlatformName(platform: string): string {
  const names: Record<string, string> = {
    douyin: '抖音',
    bilibili: '哔哩哔哩',
    youtube: 'YouTube',
    kuaishou: '快手',
    zhihu: '知乎',
    xiaohongshu: '小红书',
    weixin: '微信公众号',
    jianshu: '简书',
    csdn: 'CSDN',
  }
  return names[platform] || platform
}

function getPlatformIcon(platform: string): string {
  const icons: Record<string, string> = {
    douyin: '🎵',
    bilibili: '📺',
    youtube: '▶️',
    kuaishou: '⚡',
    zhihu: '💬',
    xiaohongshu: '📕',
    weixin: '💼',
    jianshu: '📝',
    csdn: '💻',
  }
  return icons[platform] || '📱'
}
