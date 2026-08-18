'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

interface Project {
  id: string
  title: string
  type: string
  content?: string
}

interface Publication {
  id: string
  platform: string
  status: string
  platformUrl?: string
  publishedAt?: string
}

interface PlatformAccount {
  id: string
  accountName: string | null
  isActive: boolean
}

interface Platform {
  platform: string
  name: string
  icon: string
  configured: boolean
  accounts: PlatformAccount[]
}

export default function PublishPage() {
  const router = useRouter()
  const { token, isAuthenticated } = useAuthStore()

  const [projects, setProjects] = useState<Project[]>([])
  const [publications, setPublications] = useState<Publication[]>([])
  const [platforms, setPlatforms] = useState<Platform[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isPublishing, setIsPublishing] = useState(false)

  // 发布表单
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [publishTitle, setPublishTitle] = useState('')
  const [publishContent, setPublishContent] = useState('')

  useEffect(() => {
    if (!isAuthenticated || !token) {
      router.push('/')
      return
    }
    fetchData()
  }, [isAuthenticated, token, router])

  const fetchData = async () => {
    setIsLoading(true)
    try {
      const [projectsRes, publicationsRes, platformsRes] = await Promise.all([
        fetch('/api/projects', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/publish', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/platforms', { headers: { Authorization: `Bearer ${token}` } }),
      ])

      const projectsData = await projectsRes.json()
      const publicationsData = await publicationsRes.json()
      const platformsData = await platformsRes.json()

      if (projectsData.success) {
        setProjects(projectsData.data || [])
      }
      if (publicationsData.success) {
        setPublications(publicationsData.data || [])
      }
      if (platformsData.success) {
        setPlatforms(platformsData.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleProjectSelect = (project: Project) => {
    setSelectedProject(project)
    setPublishTitle(project.title)
    setPublishContent(project.content || '')
  }

  const togglePlatform = (accountId: string) => {
    setSelectedPlatforms(prev =>
      prev.includes(accountId)
        ? prev.filter(p => p !== accountId)
        : [...prev, accountId]
    )
  }

  const handlePublish = async () => {
    if (!selectedProject || selectedPlatforms.length === 0 || !publishTitle || !publishContent) {
      alert('请填写完整信息')
      return
    }

    setIsPublishing(true)
    try {
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          projectId: selectedProject.id,
          platforms: selectedPlatforms,
          title: publishTitle,
          content: publishContent,
        }),
      })
      const data = await res.json()
      if (data.success) {
        alert(`发布完成！成功: ${data.data.summary.success}/${data.data.summary.total}`)
        fetchData()
        setSelectedProject(null)
        setSelectedPlatforms([])
      } else {
        alert(data.message || '发布失败')
      }
    } catch (error) {
      console.error('Failed to publish:', error)
      alert('发布失败')
    } finally {
      setIsPublishing(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge variant="success">成功</Badge>
      case 'failed':
        return <Badge variant="destructive">失败</Badge>
      case 'pending':
        return <Badge variant="warning">待处理</Badge>
      case 'publishing':
        return <Badge>发布中</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  const getPlatformIcon = (platformId: string) => {
    return platforms.find(p => p.platform === platformId)?.icon || '📁'
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-500">加载中...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-in-out">
      <div className="flex items-center justify-between mt-2 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">发布中心</h1>
          <p className="mt-1 text-sm text-slate-500">一键发布到全网各大自媒体平台。</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 选择项目 */}
        <Card>
          <CardHeader>
            <CardTitle>1. 选择要发布的内容</CardTitle>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <p className="text-slate-500">暂无项目，请先创建项目</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {projects.map((project) => (
                  <div
                    key={project.id}
                    onClick={() => handleProjectSelect(project)}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${selectedProject?.id === project.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    <p className="font-medium">{project.title}</p>
                    <p className="text-sm text-slate-500">{project.type}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 选择平台 */}
        <Card>
          <CardHeader>
            <CardTitle>2. 选择发布平台</CardTitle>
          </CardHeader>
          <CardContent>
            {platforms.filter(p => p.configured && p.accounts.length > 0).length === 0 ? (
              <p className="text-slate-500 text-sm">暂未配置发布平台账号，请前往设置中心添加。</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {platforms.filter(p => p.configured).map((platform) => (
                  platform.accounts.map((account) => (
                    <button
                      key={account.id}
                      onClick={() => togglePlatform(account.id)}
                      className={`p-3 rounded-lg border text-left transition-colors flex flex-col gap-1 relative overflow-hidden ${selectedPlatforms.includes(account.id)
                        ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500'
                        : 'border-slate-200 hover:border-indigo-300'
                        }`}
                    >
                      {selectedPlatforms.includes(account.id) && (
                        <div className="absolute top-0 right-0 bg-indigo-500 text-white text-[10px] px-2 py-0.5 rounded-bl-lg font-medium">已选</div>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{platform.icon}</span>
                        <span className="text-sm font-medium text-slate-800">{platform.name}</span>
                      </div>
                      <span className="text-xs text-slate-500 truncate w-full" title={account.accountName || '默认账号'}>
                        {account.accountName || '默认账号'}
                      </span>
                    </button>
                  ))
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 发布内容 */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>3. 确认发布内容</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">标题</label>
              <Input
                placeholder="输入标题"
                value={publishTitle}
                onChange={(e) => setPublishTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">内容</label>
              <Textarea
                placeholder="输入内容"
                value={publishContent}
                onChange={(e) => setPublishContent(e.target.value)}
                rows={6}
              />
            </div>
            <Button
              className="w-full"
              onClick={handlePublish}
              disabled={isPublishing || !selectedProject || selectedPlatforms.length === 0}
            >
              {isPublishing ? '发布中...' : `发布到 ${selectedPlatforms.length} 个平台`}
            </Button>
          </CardContent>
        </Card>

        {/* 发布历史 */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>发布历史</CardTitle>
          </CardHeader>
          <CardContent>
            {publications.length === 0 ? (
              <p className="text-slate-500 text-center py-4">暂无发布记录</p>
            ) : (
              <div className="space-y-2">
                {publications.map((pub) => (
                  <div
                    key={pub.id}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{getPlatformIcon(pub.platform)}</span>
                      <div>
                        <p className="font-medium">{pub.platform}</p>
                        {pub.platformUrl && (
                          <a
                            href={pub.platformUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-500 hover:underline"
                          >
                            查看 →
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      {getStatusBadge(pub.status)}
                      {pub.publishedAt && (
                        <p className="text-xs text-slate-500 mt-1">
                          {new Date(pub.publishedAt).toLocaleDateString('zh-CN')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
