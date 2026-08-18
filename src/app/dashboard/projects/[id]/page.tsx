'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'
import { useApiKeyStore } from '@/stores/apiKeyStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface Project {
  id: string
  title: string
  type: 'ARTICLE' | 'VIDEO' | 'SCRIPT'
  status: 'DRAFT' | 'GENERATING' | 'COMPLETED' | 'PUBLISHED'
  content?: string
  outline?: string
  description?: string
  tags?: string
  createdAt: string
  updatedAt: string
}

export default function ProjectDetail() {
  const router = useRouter()
  const params = useParams()
  const projectId = params.id as string

  const { token, isAuthenticated } = useAuthStore()
  const { apiKeys, setApiKeys } = useApiKeyStore()

  const [project, setProject] = useState<Project | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedContent, setGeneratedContent] = useState('')

  // 生成参数
  const [generateType, setGenerateType] = useState<'article' | 'script' | 'titles'>('article')
  const [articleType, setArticleType] = useState<'article' | 'essay' | 'science'>('article')
  const [contentLength, setContentLength] = useState<'short' | 'medium' | 'long'>('medium')
  const [scriptDuration, setScriptDuration] = useState<'short' | 'medium' | 'long'>('medium')
  const [generationPrompt, setGenerationPrompt] = useState('')

  useEffect(() => {
    if (!isAuthenticated || !token) {
      router.push('/')
      return
    }
    fetchProject()
    fetchApiKeys()
  }, [isAuthenticated, token, router, projectId])

  const fetchProject = async () => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.success) {
        setProject(data.data)
        setGeneratedContent(data.data.content || '')
      }
    } catch (error) {
      console.error('Failed to fetch project:', error)
    } finally {
      setIsLoading(false)
    }
  }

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
    }
  }

  const handleGenerate = async () => {
    if (!generationPrompt.trim()) return
    if (apiKeys.length === 0) {
      alert('请先在设置中添加 API Key')
      return
    }

    setIsGenerating(true)
    try {
      let params: any = {}

      if (generateType === 'article') {
        params = {
          title: generationPrompt,
          articleType,
          length: contentLength,
          style: '专业',
        }
      } else if (generateType === 'script') {
        params = {
          topic: generationPrompt,
          duration: scriptDuration,
          style: '通俗易懂',
        }
      } else if (generateType === 'titles') {
        params = {
          content: generationPrompt,
          count: 5,
        }
      }

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          type: generateType,
          projectId,
          params,
        }),
      })

      const data = await res.json()
      if (data.success) {
        setGeneratedContent(data.data.content)
        // 重新获取项目信息
        fetchProject()
      } else {
        alert(data.message || '生成失败')
      }
    } catch (error) {
      console.error('Failed to generate:', error)
      alert('生成失败，请重试')
    } finally {
      setIsGenerating(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return <Badge variant="secondary">草稿</Badge>
      case 'GENERATING':
        return <Badge variant="warning">生成中</Badge>
      case 'COMPLETED':
        return <Badge variant="success">已完成</Badge>
      case 'PUBLISHED':
        return <Badge>已发布</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'ARTICLE':
        return '文章'
      case 'VIDEO':
        return '视频'
      case 'SCRIPT':
        return '脚本'
      default:
        return type
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-500">加载中...</div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-500">项目不存在</div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-in-out">
      <div className="flex items-center justify-between bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100/60 ring-1 ring-slate-900/5">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/dashboard')}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <span className="sr-only">← 返回</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{project.title}</h1>
            <div className="flex items-center gap-2 text-sm text-slate-500 mt-1">
              <span>类型: {getTypeLabel(project.type)}</span>
              <span>•</span>
              {getStatusBadge(project.status)}
            </div>
          </div>
        </div>
      </div>

      <div className="">
        {apiKeys.length === 0 ? (
          <Card className="mb-6">
            <CardContent className="py-8 text-center">
              <p className="text-slate-500 mb-4">请先配置 API Key 才能使用内容生成功能</p>
              <Button onClick={() => router.push('/dashboard/settings')}>
                前往设置
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 生成面板 */}
            <Card>
              <CardHeader>
                <CardTitle>内容生成</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">生成类型</label>
                  <Select value={generateType} onValueChange={(v) => setGenerateType(v as any)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="article">文章生成</SelectItem>
                      <SelectItem value="script">视频脚本</SelectItem>
                      <SelectItem value="titles">标题生成</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {generateType === 'article' && (
                  <>
                    <div>
                      <label className="text-sm font-medium mb-2 block">文章类型</label>
                      <Select value={articleType} onValueChange={(v) => setArticleType(v as any)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="article">自媒体文章</SelectItem>
                          <SelectItem value="essay">作文/散文</SelectItem>
                          <SelectItem value="science">科普文章</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">文章长度</label>
                      <Select value={contentLength} onValueChange={(v) => setContentLength(v as any)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="short">短篇 (800-1000字)</SelectItem>
                          <SelectItem value="medium">中篇 (1500-2000字)</SelectItem>
                          <SelectItem value="long">长篇 (3000-4000字)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}

                {generateType === 'script' && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">脚本时长</label>
                    <Select value={scriptDuration} onValueChange={(v) => setScriptDuration(v as any)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="short">短视频 (1-2分钟)</SelectItem>
                        <SelectItem value="medium">中视频 (3-5分钟)</SelectItem>
                        <SelectItem value="long">长视频 (8-10分钟)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium mb-2 block">
                    {generateType === 'titles' ? '内容摘要' : '主题/关键词'}
                  </label>
                  <Textarea
                    placeholder={
                      generateType === 'titles'
                        ? '输入文章或脚本的主要内容...'
                        : '输入你想要生成的主题...'
                    }
                    value={generationPrompt}
                    onChange={(e) => setGenerationPrompt(e.target.value)}
                    rows={4}
                  />
                </div>

                <Button
                  className="w-full"
                  onClick={handleGenerate}
                  disabled={isGenerating || !generationPrompt.trim()}
                >
                  {isGenerating ? '生成中...' : '🚀 开始生成'}
                </Button>
              </CardContent>
            </Card>

            {/* 内容展示 */}
            <Card>
              <CardHeader>
                <CardTitle>生成结果</CardTitle>
              </CardHeader>
              <CardContent>
                {generatedContent ? (
                  <div className="prose prose-sm max-w-none">
                    <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700 bg-slate-50 p-4 rounded-lg max-h-[500px] overflow-y-auto">
                      {generatedContent}
                    </pre>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400">
                    <p>生成的内容将显示在这里</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* 历史记录 */}
        {project.content && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>项目内容</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700">
                {project.content}
              </pre>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
