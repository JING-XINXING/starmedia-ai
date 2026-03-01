'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'
import { useApiKeyStore } from '@/stores/apiKeyStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface Project {
  id: string
  title: string
  type: string
  content?: string
}

// 预设音色
const VOICES = [
  { id: 'rachel', name: 'Rachel', gender: 'female', description: '清澈女声' },
  { id: 'domi', name: 'Domi', gender: 'female', description: '温柔女声' },
  { id: 'bella', name: 'Bella', gender: 'female', description: '活泼女声' },
  { id: 'arnold', name: 'Arnold', gender: 'male', description: '成熟男声' },
  { id: 'adam', name: 'Adam', gender: 'male', description: '自然男声' },
  { id: 'sam', name: 'Sam', gender: 'male', description: '年轻男声' },
]

export default function VideoPage() {
  const router = useRouter()
  const { token, isAuthenticated } = useAuthStore()
  const { apiKeys, setApiKeys } = useApiKeyStore()

  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)

  // 生成参数
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [inputText, setInputText] = useState('')
  const [selectedVoice, setSelectedVoice] = useState('rachel')
  const [generatedAudio, setGeneratedAudio] = useState<string | null>(null)
  const [generationProgress, setGenerationProgress] = useState('')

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
      const [projectsRes, keysRes] = await Promise.all([
        fetch('/api/projects', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/keys', { headers: { Authorization: `Bearer ${token}` } }),
      ])

      const projectsData = await projectsRes.json()
      const keysData = await keysRes.json()

      if (projectsData.success) {
        setProjects(projectsData.data || [])
      }
      if (keysData.success) {
        setApiKeys(keysData.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleProjectSelect = (project: Project) => {
    setSelectedProject(project)
    // 如果项目有内容，自动填充
    if (project.content) {
      setInputText(project.content)
    }
  }

  const handleGenerate = async () => {
    if (!inputText.trim()) {
      alert('请输入要转换的文字')
      return
    }

    const hasElevenLabsKey = apiKeys.some(k => k.provider === 'elevenlabs')
    if (!hasElevenLabsKey) {
      alert('请先在设置中添加 ElevenLabs API Key')
      router.push('/dashboard/settings')
      return
    }

    setIsGenerating(true)
    setGeneratedAudio(null)
    setGenerationProgress('正在生成语音...')

    try {
      const res = await fetch('/api/video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          type: 'tts',
          projectId: selectedProject?.id,
          params: {
            text: inputText,
            voiceId: selectedVoice,
          },
        }),
      })

      const data = await res.json()
      if (data.success) {
        setGeneratedAudio(data.data.audioBase64)
        setGenerationProgress(`生成完成！时长约 ${data.data.duration} 秒`)
      } else {
        alert(data.message || '生成失败')
        setGenerationProgress('')
      }
    } catch (error) {
      console.error('Failed to generate:', error)
      alert('生成失败')
      setGenerationProgress('')
    } finally {
      setIsGenerating(false)
    }
  }

  const downloadAudio = () => {
    if (!generatedAudio) return

    const link = document.createElement('a')
    link.href = generatedAudio
    link.download = `tts_${Date.now()}.mp3`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-500">加载中...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-in-out max-w-5xl mx-auto">
      <div className="flex items-center justify-between mt-2 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">视频生成工作流</h1>
          <p className="mt-1 text-sm text-slate-500">使用顶级 AI 语音合成，几秒内完成专业配音。</p>
        </div>
      </div>

      <div className="">
        {/* 检查 API Key */}
        {!apiKeys.some(k => k.provider === 'elevenlabs') && (
          <Card className="mb-6">
            <CardContent className="py-6 text-center">
              <p className="text-slate-500 mb-4">请先配置 ElevenLabs API Key 才能使用 AI 配音功能</p>
              <Button onClick={() => router.push('/dashboard/settings')}>
                前往设置
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 输入区域 */}
          <Card>
            <CardHeader>
              <CardTitle>AI 配音</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* 选择项目 */}
              <div>
                <label className="text-sm font-medium mb-2 block">关联项目（可选）</label>
                <select
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                  value={selectedProject?.id || ''}
                  onChange={(e) => {
                    const project = projects.find(p => p.id === e.target.value)
                    if (project) handleProjectSelect(project)
                  }}
                >
                  <option value="">不关联项目</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* 选择音色 */}
              <div>
                <label className="text-sm font-medium mb-2 block">选择音色</label>
                <Select value={selectedVoice} onValueChange={setSelectedVoice}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VOICES.map((voice) => (
                      <SelectItem key={voice.id} value={voice.id}>
                        {voice.name} - {voice.description}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 输入文字 */}
              <div>
                <label className="text-sm font-medium mb-2 block">输入要转换的文字</label>
                <Textarea
                  placeholder="输入视频脚本或文章内容..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  rows={10}
                />
                <p className="text-xs text-slate-500 mt-1">
                  字数: {inputText.length} | 预估时长: {Math.ceil(inputText.length / 15)} 秒
                </p>
              </div>

              <Button
                className="w-full"
                onClick={handleGenerate}
                disabled={isGenerating || !inputText.trim() || !apiKeys.some(k => k.provider === 'elevenlabs')}
              >
                {isGenerating ? '生成中...' : '🎤 开始生成语音'}
              </Button>
            </CardContent>
          </Card>

          {/* 预览区域 */}
          <Card>
            <CardHeader>
              <CardTitle>预览 & 下载</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {generationProgress && (
                <div className="text-center py-4">
                  <p className="text-slate-500">{generationProgress}</p>
                </div>
              )}

              {generatedAudio ? (
                <div className="space-y-4">
                  <div className="bg-slate-100 rounded-lg p-4">
                    <audio
                      controls
                      className="w-full"
                      src={generatedAudio}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={downloadAudio} className="flex-1">
                      ⬇️ 下载音频
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setGeneratedAudio(null)
                        setGenerationProgress('')
                      }}
                      className="flex-1"
                    >
                      🔄 重新生成
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400">
                  <p className="text-4xl mb-4">🎤</p>
                  <p>生成的音频将显示在这里</p>
                </div>
              )}

              {/* 音色预览 */}
              <div className="border-t pt-4">
                <h4 className="text-sm font-medium mb-2">音色预览</h4>
                <div className="grid grid-cols-2 gap-2">
                  {VOICES.slice(0, 4).map((voice) => (
                    <div
                      key={voice.id}
                      className={`p-2 rounded border text-center cursor-pointer ${selectedVoice === voice.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200'
                        }`}
                      onClick={() => setSelectedVoice(voice.id)}
                    >
                      <span className="text-xs">{voice.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
