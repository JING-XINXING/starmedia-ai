'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface ApiKey {
  id: string
  provider: string
  isActive: boolean
  createdAt: string
}

interface PlatformInfo {
  platform: string
  name: string
  icon: string
  configured: boolean
  accountName: string | null
  isActive: boolean
  expiresAt: string | null
  credentialFields: { key: string; label: string; required: boolean; placeholder: string }[]
}

export default function Settings() {
  const router = useRouter()
  const { user, token, isAuthenticated } = useAuthStore()

  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [platforms, setPlatforms] = useState<PlatformInfo[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)

  // 新增 Key 表单
  const [newProvider, setNewProvider] = useState('minimax')
  const [newKeyValue, setNewKeyValue] = useState('')

  // 平台账号表单
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null)
  const [platformCredentials, setPlatformCredentials] = useState<Record<string, string>>({})
  const [platformAccountName, setPlatformAccountName] = useState('')
  const [isSavingPlatform, setIsSavingPlatform] = useState(false)

  useEffect(() => {
    if (!isAuthenticated || !token) {
      router.push('/')
      return
    }
    fetchApiKeys()
    fetchPlatforms()
  }, [isAuthenticated, token, router])

  const fetchApiKeys = async () => {
    try {
      const res = await fetch('/api/keys', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.success) {
        setApiKeys(data.data)
      }
    } catch (error) {
      console.error('Failed to fetch API keys:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchPlatforms = async () => {
    try {
      const res = await fetch('/api/platforms', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.success) {
        setPlatforms(data.data)
      }
    } catch (error) {
      console.error('Failed to fetch platforms:', error)
    }
  }

  const handleAddKey = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newKeyValue.trim()) return

    setIsAdding(true)
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          provider: newProvider,
          keyValue: newKeyValue,
        }),
      })

      const data = await res.json()
      if (data.success) {
        setApiKeys([data.data, ...apiKeys])
        setNewKeyValue('')
      } else {
        alert(data.message || '添加失败')
      }
    } catch (error) {
      console.error('Failed to add API key:', error)
      alert('添加失败')
    } finally {
      setIsAdding(false)
    }
  }

  const handleDeleteKey = async (id: string) => {
    if (!confirm('确定要删除这个 API Key 吗？')) return

    try {
      const res = await fetch(`/api/keys?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      const data = await res.json()
      if (data.success) {
        setApiKeys(apiKeys.filter((k) => k.id !== id))
      } else {
        alert(data.message || '删除失败')
      }
    } catch (error) {
      console.error('Failed to delete API key:', error)
      alert('删除失败')
    }
  }

  const handleSelectPlatform = (platform: PlatformInfo) => {
    setSelectedPlatform(platform.platform)
    setPlatformCredentials({})
    setPlatformAccountName(platform.accountName || '')

    // 如果已配置，加载已有凭证
    if (platform.configured) {
      // 需要从服务器获取已保存的凭证（这里简化处理，实际应该从API获取）
    }
  }

  const handleSavePlatform = async () => {
    if (!selectedPlatform || Object.keys(platformCredentials).length === 0) {
      alert('请填写平台凭证')
      return
    }

    setIsSavingPlatform(true)
    try {
      const res = await fetch('/api/platforms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          platform: selectedPlatform,
          accountName: platformAccountName || null,
          credentials: platformCredentials,
        }),
      })

      const data = await res.json()
      if (data.success) {
        alert('保存成功！')
        fetchPlatforms()
        setSelectedPlatform(null)
        setPlatformCredentials({})
        setPlatformAccountName('')
      } else {
        alert(data.message || '保存失败')
      }
    } catch (error) {
      console.error('Failed to save platform:', error)
      alert('保存失败')
    } finally {
      setIsSavingPlatform(false)
    }
  }

  const handleDeletePlatform = async (platform: string) => {
    if (!confirm(`确定要删除 ${platform} 的账号配置吗？`)) return

    try {
      const res = await fetch(`/api/platforms?platform=${platform}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      const data = await res.json()
      if (data.success) {
        fetchPlatforms()
      } else {
        alert(data.message || '删除失败')
      }
    } catch (error) {
      console.error('Failed to delete platform:', error)
      alert('删除失败')
    }
  }

  const getProviderLabel = (provider: string) => {
    switch (provider) {
      case 'minimax':
        return 'MiniMax'
      case 'qwen':
        return '通义千问'
      case 'elevenlabs':
        return 'ElevenLabs'
      default:
        return provider
    }
  }

  const getCurrentPlatformFields = () => {
    if (!selectedPlatform) return []
    return platforms.find(p => p.platform === selectedPlatform)?.credentialFields || []
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-in-out max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">系统设置</h1>
      </div>

      <Tabs defaultValue="apikeys" className="space-y-6">
        <TabsList>
          <TabsTrigger value="apikeys">AI API</TabsTrigger>
          <TabsTrigger value="platforms">发布平台</TabsTrigger>
        </TabsList>

        {/* AI API Key 管理 */}
        <TabsContent value="apikeys" className="space-y-6">
          {/* 用户信息 */}
          <Card>
            <CardHeader>
              <CardTitle>账户信息</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-sm">
                  <span className="text-slate-500">邮箱：</span>
                  {user?.email}
                </p>
                <p className="text-sm">
                  <span className="text-slate-500">昵称：</span>
                  {user?.nickname || '未设置'}
                </p>
                <p className="text-sm">
                  <span className="text-slate-500">角色：</span>
                  {user?.role === 'ADMIN' ? '管理员' : '用户'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* API Key 管理 */}
          <Card>
            <CardHeader>
              <CardTitle>API Key 管理</CardTitle>
              <CardDescription>
                配置你的 AI 服务 API Key，用于内容生成等功能
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 添加新 Key */}
              <form onSubmit={handleAddKey} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">服务提供商</label>
                    <select
                      className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={newProvider}
                      onChange={(e) => setNewProvider(e.target.value)}
                    >
                      <option value="minimax">MiniMax (内容生成)</option>
                      <option value="qwen">通义千问 (内容生成)</option>
                      <option value="elevenlabs">ElevenLabs (AI配音)</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium mb-2 block">API Key</label>
                    <Input
                      placeholder="输入 API Key"
                      value={newKeyValue}
                      onChange={(e) => setNewKeyValue(e.target.value)}
                    />
                  </div>
                </div>
                <Button type="submit" disabled={isAdding || !newKeyValue.trim()}>
                  {isAdding ? '添加中...' : '添加 Key'}
                </Button>
              </form>

              {/* 已有 Key 列表 */}
              <div>
                <h3 className="text-sm font-medium mb-3">已配置的 API Key</h3>
                {isLoading ? (
                  <p className="text-slate-500 text-sm">加载中...</p>
                ) : apiKeys.length === 0 ? (
                  <p className="text-slate-500 text-sm">暂无已配置的 API Key</p>
                ) : (
                  <div className="space-y-2">
                    {apiKeys.map((key) => (
                      <div
                        key={key.id}
                        className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <Badge variant={key.isActive ? 'success' : 'secondary'}>
                            {key.isActive ? '启用' : '禁用'}
                          </Badge>
                          <span className="font-medium">{getProviderLabel(key.provider)}</span>
                          <span className="text-sm text-slate-500">
                            添加于 {new Date(key.createdAt).toLocaleDateString('zh-CN')}
                          </span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteKey(key.id)}
                        >
                          删除
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* MiniMax API Key 说明 */}
          <Card>
            <CardHeader>
              <CardTitle>📖 MiniMax API Key 申请指南</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-slate-600">
              <ol className="list-decimal list-inside space-y-1">
                <li>访问 <a href="https://platform.minimaxi.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">MiniMax 开放平台</a></li>
                <li>注册/登录账号</li>
                <li>在控制台创建 API Key</li>
                <li>复制 Key 并添加到上方表单</li>
              </ol>
              <p className="text-slate-500 mt-2">
                注意：MiniMax API 支持文本生成、语音合成等功能，是本系统的主要 AI 能力来源。
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 发布平台账号配置 */}
        <TabsContent value="platforms" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>发布平台账号配置</CardTitle>
              <CardDescription>
                配置你的社交媒体平台账号，用于一键发布内容
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* 平台列表 */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                {platforms.map((platform) => (
                  <div
                    key={platform.platform}
                    className={`p-4 border rounded-lg cursor-pointer transition-all ${selectedPlatform === platform.platform
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-slate-200 hover:border-slate-300'
                      }`}
                    onClick={() => handleSelectPlatform(platform)}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">{platform.icon}</span>
                      <span className="font-medium">{platform.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={platform.configured ? 'success' : 'secondary'}>
                        {platform.configured ? '已配置' : '未配置'}
                      </Badge>
                      {platform.isActive && platform.configured && (
                        <Badge variant="outline">启用中</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* 凭证填写表单 */}
              {selectedPlatform && (
                <div className="border-t pt-6">
                  <h3 className="text-lg font-medium mb-4">
                    配置 {platforms.find(p => p.platform === selectedPlatform)?.name} 账号
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">账号名称（可选）</label>
                      <Input
                        placeholder="用于标识这个账号"
                        value={platformAccountName}
                        onChange={(e) => setPlatformAccountName(e.target.value)}
                      />
                    </div>

                    {getCurrentPlatformFields().map((field) => (
                      <div key={field.key}>
                        <label className="text-sm font-medium mb-2 block">
                          {field.label}
                          {field.required && <span className="text-red-500"> *</span>}
                        </label>
                        <Input
                          placeholder={field.placeholder}
                          value={platformCredentials[field.key] || ''}
                          onChange={(e) => setPlatformCredentials({
                            ...platformCredentials,
                            [field.key]: e.target.value,
                          })}
                        />
                      </div>
                    ))}

                    <div className="flex gap-4 pt-4">
                      <Button
                        onClick={handleSavePlatform}
                        disabled={isSavingPlatform}
                      >
                        {isSavingPlatform ? '保存中...' : '保存配置'}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => handleDeletePlatform(selectedPlatform)}
                      >
                        删除配置
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setSelectedPlatform(null)}
                      >
                        取消
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 平台配置说明 */}
          <Card>
            <CardHeader>
              <CardTitle>📖 平台配置说明</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-slate-600">
              <div>
                <h4 className="font-medium mb-2">🎵 抖音</h4>
                <p>需要在 <a href="https://open.douyin.com" target="_blank" className="text-blue-600">抖音开放平台</a> 创建应用并获取 Client Key 和 Client Secret</p>
              </div>
              <div>
                <h4 className="font-medium mb-2">📺 哔哩哔哩</h4>
                <p>需要在 <a href="https://open.bilibili.com" target="_blank" className="text-blue-600">B站开放平台</a> 创建应用，或使用浏览器 Cookie 中的 SESSDATA</p>
              </div>
              <div>
                <h4 className="font-medium mb-2">📕 小红书</h4>
                <p>需要登录小红书网页版，提取 Cookie 和 Web ID</p>
              </div>
              <div>
                <h4 className="font-medium mb-2">💼 微信公众号</h4>
                <p>需要在 <a href="https://mp.weixin.qq.com" target="_blank" className="text-blue-600">微信公众平台</a> 获取 AppID 和 AppSecret</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
