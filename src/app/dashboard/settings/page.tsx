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

interface PlatformAccount {
  id: string
  accountName: string | null
  isActive: boolean
  expiresAt: string | null
}

interface PlatformInfo {
  platform: string
  name: string
  icon: string
  configured: boolean
  accounts: PlatformAccount[]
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
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformInfo | null>(null)
  const [platformCredentials, setPlatformCredentials] = useState<Record<string, string>>({})
  const [platformAccountName, setPlatformAccountName] = useState('')
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null)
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
    setSelectedPlatform(platform)
    setPlatformCredentials({})
    setPlatformAccountName('')
    setEditingAccountId(null)
  }

  const handleEditAccount = (platform: PlatformInfo, account: PlatformAccount) => {
    setSelectedPlatform(platform)
    setPlatformCredentials({}) // Ideally fetch from server, but API doesn't return credentials logic yet, leaving blank for user to re-input or update
    setPlatformAccountName(account.accountName || '')
    setEditingAccountId(account.id)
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
          id: editingAccountId,
          platform: selectedPlatform.platform,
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
        setEditingAccountId(null)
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

  const handleDeletePlatform = async (accountId: string) => {
    if (!confirm('确定要删除这个账号配置吗？')) return

    try {
      const res = await fetch(`/api/platforms?id=${accountId}`, {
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
    const labels: Record<string, string> = {
      deepseek: 'DeepSeek',
      qwen: '通义千问 (Qwen)',
      kimi: 'Kimi (月之暗面)',
      zhipu: '智谱 (ZhiPu)',
      minimax: 'MiniMax',
      doubao: '豆包 (DouBao)',
      ollama: 'Ollama (本地)',
      elevenlabs: 'ElevenLabs',
    }
    return labels[provider] || provider
  }

  const getCurrentPlatformFields = () => {
    if (!selectedPlatform) return []
    return selectedPlatform.credentialFields || []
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
                      title="选择AI服务提供商"
                    >
                      <optgroup label="大语言模型 (内容生成)">
                        <option value="deepseek">🔮 DeepSeek</option>
                        <option value="qwen">🌐 通义千问 (Qwen)</option>
                        <option value="kimi">🌙 Kimi (月之暗面)</option>
                        <option value="zhipu">🧠 智谱 (ZhiPu)</option>
                        <option value="minimax">✨ MiniMax</option>
                        <option value="doubao">🫘 豆包 (DouBao)</option>
                      </optgroup>
                      <optgroup label="语音服务">
                        <option value="elevenlabs">🔊 ElevenLabs (AI配音)</option>
                      </optgroup>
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

          {/* API Key 申请指南 */}
          <Card>
            <CardHeader>
              <CardTitle>📖 大模型 API Key 申请指南</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-slate-600">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-slate-50">
                  <h4 className="font-medium mb-2">🔮 DeepSeek</h4>
                  <p>访问 <a href="https://platform.deepseek.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">platform.deepseek.com</a> 注册并获取 API Key</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <h4 className="font-medium mb-2">🌐 通义千问 (Qwen)</h4>
                  <p>访问 <a href="https://dashscope.console.aliyun.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">阿里云百炼平台</a> 开通 DashScope 服务</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <h4 className="font-medium mb-2">🌙 Kimi (月之暗面)</h4>
                  <p>访问 <a href="https://platform.moonshot.cn" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Moonshot 开放平台</a> 注册并创建 Key</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <h4 className="font-medium mb-2">🧠 智谱 (ZhiPu)</h4>
                  <p>访问 <a href="https://open.bigmodel.cn" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">智谱 AI 开放平台</a> 注册并获取 Key</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <h4 className="font-medium mb-2">✨ MiniMax</h4>
                  <p>访问 <a href="https://platform.minimaxi.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">MiniMax 开放平台</a> 注册并创建 Key</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <h4 className="font-medium mb-2">🫘 豆包 (DouBao)</h4>
                  <p>访问 <a href="https://console.volcengine.com/ark" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">火山引擎方舟平台</a> 开通豆包大模型。环境变量可使用 <code className="bg-white px-1 rounded">DOUBAO_API_KEY</code> 或控制台常见的 <code className="bg-white px-1 rounded">ARK_API_KEY</code>（二选一）。</p>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-100">
                <h4 className="font-medium mb-2">🦙 Ollama (本地部署)</h4>
                <p>Ollama 在本地运行，一般无需 API Key。默认连接 <code className="bg-white px-1 rounded">http://127.0.0.1:11434/v1</code>（可用环境变量 <code className="bg-white px-1 rounded">OLLAMA_BASE_URL</code> 覆盖，避免 localhost 解析到 IPv6 导致连不上）。请先安装 <a href="https://ollama.ai" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Ollama</a> 并拉取模型。</p>
              </div>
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                {platforms.map((platform) => (
                  <div key={platform.platform} className="border border-slate-200 rounded-xl overflow-hidden bg-white hover:border-indigo-200 transition-colors shadow-sm">
                    <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{platform.icon}</span>
                        <span className="font-medium text-slate-800">{platform.name}</span>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => handleSelectPlatform(platform)} className="h-8 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50">
                        + 添加账号
                      </Button>
                    </div>

                    <div className="p-4">
                      {platform.configured ? (
                        <div className="space-y-3">
                          {platform.accounts.map(account => (
                            <div key={account.id} className="flex justify-between items-center p-3 rounded-lg border border-slate-100 bg-slate-50 hover:bg-white transition-colors cursor-pointer group" onClick={() => handleEditAccount(platform, account)}>
                              <div>
                                <div className="font-medium text-sm text-slate-900 mb-1">{account.accountName || '默认账号'}</div>
                                <div className="flex gap-2">
                                  <Badge variant={account.isActive ? 'success' : 'secondary'} className="text-[10px] px-1.5 py-0 h-4">
                                    {account.isActive ? '运行中' : '已停用'}
                                  </Badge>
                                </div>
                              </div>
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-slate-400 hover:text-red-500 hover:bg-red-50" onClick={(e) => { e.stopPropagation(); handleDeletePlatform(account.id) }}>
                                  删除
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-6">
                          <p className="text-sm text-slate-500 mb-3">暂未配置账号</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* 凭证填写表单 */}
              {selectedPlatform && (
                <div className="border border-indigo-100 rounded-xl p-6 bg-indigo-50/30">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <span className="text-2xl">{selectedPlatform.icon}</span>
                      {editingAccountId ? `编辑` : `添加`} {selectedPlatform.name} 账号
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                      <label className="text-sm font-medium mb-2 block text-slate-700">账号标识（如：我的小红书大号）</label>
                      <Input
                        placeholder="用于在发布时区分多个账号"
                        value={platformAccountName}
                        onChange={(e) => setPlatformAccountName(e.target.value)}
                        className="bg-white"
                      />
                    </div>

                    {getCurrentPlatformFields().map((field) => (
                      <div key={field.key} className={getCurrentPlatformFields().length === 1 ? 'md:col-span-2' : ''}>
                        <label className="text-sm font-medium mb-2 block text-slate-700">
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
                          className="bg-white"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-4 pt-6 mt-6 border-t border-indigo-100/50">
                    <Button
                      onClick={handleSavePlatform}
                      disabled={isSavingPlatform}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white min-w-[120px]"
                    >
                      {isSavingPlatform ? '保存中...' : '保存配置'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setSelectedPlatform(null)}
                      className="border-slate-200 text-slate-600 hover:bg-slate-50"
                    >
                      取消
                    </Button>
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
                <p>需要在 <a href="https://open.douyin.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">抖音开放平台</a> 创建应用并获取 Client Key 和 Client Secret</p>
              </div>
              <div>
                <h4 className="font-medium mb-2">📺 哔哩哔哩</h4>
                <p>需要在 <a href="https://open.bilibili.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">B站开放平台</a> 创建应用，或使用浏览器 Cookie 中的 SESSDATA</p>
              </div>
              <div>
                <h4 className="font-medium mb-2">📕 小红书</h4>
                <p>需要登录小红书网页版，提取 Cookie 和 Web ID</p>
              </div>
              <div>
                <h4 className="font-medium mb-2">💼 微信公众号</h4>
                <p>需要在 <a href="https://mp.weixin.qq.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">微信公众平台</a> 获取 AppID 和 AppSecret</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
