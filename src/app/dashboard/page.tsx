'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'
import { useProjectStore, Project } from '@/stores/projectStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'
import { Plus, Folder, Video, BookOpen, Clock, Activity, FileText } from 'lucide-react'

// Mock data for the charts
const weeklyActivityData = [
  { name: '周一', value: 2 },
  { name: '周二', value: 5 },
  { name: '周三', value: 3 },
  { name: '周四', value: 8 },
  { name: '周五', value: 4 },
  { name: '周六', value: 7 },
  { name: '周日', value: 6 },
]

export default function Dashboard() {
  const router = useRouter()
  const { user, token, isAuthenticated, logout } = useAuthStore()
  const { projects, setProjects, addProject, isLoading, setLoading } = useProjectStore()
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newProjectTitle, setNewProjectTitle] = useState('')
  const [newProjectType, setNewProjectType] = useState<'ARTICLE' | 'VIDEO' | 'SCRIPT'>('ARTICLE')

  useEffect(() => {
    if (!isAuthenticated || !token) {
      router.push('/')
      return
    }
    fetchProjects()
  }, [isAuthenticated, token, router])

  const fetchProjects = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/projects', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.success) {
        setProjects(data.data)
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !newProjectTitle.trim()) return

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: newProjectTitle,
          type: newProjectType,
        }),
      })
      const data = await res.json()
      if (data.success) {
        addProject(data.data)
        setShowCreateModal(false)
        setNewProjectTitle('')
      }
    } catch (error) {
      console.error('Failed to create project:', error)
    }
  }

  const handleLogout = () => {
    logout()
    router.push('/')
  }

  const handleProjectClick = (projectId: string) => {
    router.push(`/dashboard/projects/${projectId}`)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-800'
      case 'GENERATING': return 'bg-yellow-100 text-yellow-800'
      case 'COMPLETED': return 'bg-green-100 text-green-800'
      case 'PUBLISHED': return 'bg-blue-100 text-blue-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'ARTICLE': return '文章'
      case 'VIDEO': return '视频'
      case 'SCRIPT': return '脚本'
      default: return type
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-in-out">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">你好，欢迎来到 StarMedia 👋</h1>
          <p className="mt-1 text-sm text-slate-500">从这里管理您的自媒体矩阵，AI将成为您最得力的助手。</p>
        </div>
      </div>
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="border-none shadow-sm ring-1 ring-slate-100 bg-white/60 backdrop-blur-xl transition-all hover:shadow-md hover:ring-indigo-100">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-sm font-medium text-slate-500">总内容产出</CardTitle>
            <div className="h-8 w-8 rounded-full bg-indigo-50 flex items-center justify-center">
              <Folder className="h-4 w-4 text-indigo-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">{projects.length}</div>
            <p className="text-xs text-indigo-600 mt-1 flex items-center font-medium">
              <Activity className="h-3 w-3 mr-1" />
              较上周增长 +12%
            </p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm ring-1 ring-slate-100 bg-white/60 backdrop-blur-xl transition-all hover:shadow-md hover:ring-blue-100">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-sm font-medium text-slate-500">文章文案</CardTitle>
            <div className="h-8 w-8 rounded-full bg-blue-50 flex items-center justify-center">
              <FileText className="h-4 w-4 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">
              {projects.filter(p => p.type === 'ARTICLE').length}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              累计生成 1.4W 字
            </p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm ring-1 ring-slate-100 bg-white/60 backdrop-blur-xl transition-all hover:shadow-md hover:ring-purple-100">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-sm font-medium text-slate-500">短视频项目</CardTitle>
            <div className="h-8 w-8 rounded-full bg-purple-50 flex items-center justify-center">
              <Video className="h-4 w-4 text-purple-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">
              {projects.filter(p => p.type === 'VIDEO').length}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              累计渲染 45 分钟
            </p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm ring-1 ring-slate-100 bg-white/60 backdrop-blur-xl transition-all hover:shadow-md hover:ring-orange-100">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-sm font-medium text-slate-500">脚本创作</CardTitle>
            <div className="h-8 w-8 rounded-full bg-orange-50 flex items-center justify-center">
              <BookOpen className="h-4 w-4 text-orange-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">
              {projects.filter(p => p.type === 'SCRIPT').length}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              等待转视频 2 个
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts & Actions Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Activity Chart */}
        <Card className="lg:col-span-2 border-none shadow-sm ring-1 ring-slate-100 bg-white flex flex-col">
          <CardHeader>
            <CardTitle className="text-lg">内容创作活跃度</CardTitle>
            <CardDescription>最近7天的生成频次统计</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyActivityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
                  itemStyle={{ color: '#4f46e5', fontWeight: 600 }}
                  labelStyle={{ color: '#64748b', marginBottom: '4px' }}
                />
                <Area type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="border-none shadow-sm ring-1 ring-slate-100 bg-gradient-to-br from-indigo-500 to-purple-600 text-white overflow-hidden relative">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay pointer-events-none"></div>
          <div className="absolute -right-20 -top-20 w-64 h-64 bg-white/10 blur-3xl rounded-full pointer-events-none"></div>

          <CardHeader>
            <CardTitle className="text-lg text-white">开始创作</CardTitle>
            <CardDescription className="text-indigo-100">选择您现在需要完成的任务</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 relative z-10">
            <button
              onClick={() => {
                setNewProjectType('ARTICLE');
                setShowCreateModal(true);
              }}
              className="w-full flex items-center justify-between p-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 transition-all group backdrop-blur-sm"
            >
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-indigo-100 group-hover:text-white" />
                <span className="font-medium text-white">写一篇好文章</span>
              </div>
              <Plus className="h-5 w-5 text-indigo-200 group-hover:text-white" />
            </button>
            <button
              onClick={() => {
                setNewProjectType('SCRIPT');
                setShowCreateModal(true);
              }}
              className="w-full flex items-center justify-between p-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 transition-all group backdrop-blur-sm"
            >
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-indigo-100 group-hover:text-white" />
                <span className="font-medium text-white">生成视频分镜脚本</span>
              </div>
              <Plus className="h-5 w-5 text-indigo-200 group-hover:text-white" />
            </button>
            <button
              onClick={() => {
                setNewProjectType('VIDEO');
                setShowCreateModal(true);
              }}
              className="w-full flex items-center justify-between p-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 transition-all group backdrop-blur-sm"
            >
              <div className="flex items-center gap-3">
                <Video className="h-5 w-5 text-indigo-100 group-hover:text-white" />
                <span className="font-medium text-white">AI配音合成视频</span>
              </div>
              <Plus className="h-5 w-5 text-indigo-200 group-hover:text-white" />
            </button>
          </CardContent>
        </Card>
      </div>



      {/* Projects */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-bold text-slate-900">最近项目</h2>
          <Button variant="outline" size="sm" onClick={() => router.push('/dashboard/projects')} className="text-indigo-600 border-indigo-200 hover:bg-indigo-50">
            查看全部
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-40 rounded-xl bg-slate-100 animate-pulse"></div>
            ))}
          </div>
        ) : projects.length === 0 ? (
          <Card className="border-dashed border-2 bg-transparent ring-0 shadow-none text-center py-16">
            <CardContent>
              <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Folder className="h-8 w-8 text-indigo-400" />
              </div>
              <p className="text-slate-500 font-medium mb-1">开始你的第一个创作</p>
              <p className="text-slate-400 text-sm mb-6">创建一个文章、脚本或视频项目，AI 会自动为您助力</p>
              <Button onClick={() => setShowCreateModal(true)} className="bg-indigo-600 hover:bg-indigo-700">
                <Plus className="mr-2 h-4 w-4" /> 新建项目
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.slice(0, 6).map((project) => (
              <Card
                key={project.id}
                className="group border-none shadow-sm ring-1 ring-slate-100 bg-white hover:shadow-md hover:ring-indigo-200 hover:-translate-y-1 transition-all cursor-pointer overflow-hidden relative"
                onClick={() => handleProjectClick(project.id)}
              >
                {/* Status indicator line */}
                <div className={`absolute top-0 left-0 w-full h-1 ${project.status === 'PUBLISHED' ? 'bg-blue-500' :
                  project.status === 'COMPLETED' ? 'bg-emerald-500' :
                    project.status === 'GENERATING' ? 'bg-amber-400' :
                      'bg-slate-200'
                  }`} />

                <CardHeader className="pb-3 pt-5">
                  <div className="flex justify-between items-start gap-4">
                    <CardTitle className="text-base leading-snug font-bold text-slate-800 line-clamp-2 group-hover:text-indigo-600 transition-colors">
                      {project.title}
                    </CardTitle>
                    <span className={`flex-shrink-0 px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase rounded-full border ${project.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200/50' :
                      project.status === 'GENERATING' ? 'bg-amber-50 text-amber-700 border-amber-200/50' :
                        project.status === 'PUBLISHED' ? 'bg-blue-50 text-blue-700 border-blue-200/50' :
                          'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                      {project.status === 'DRAFT' ? '草稿' : project.status === 'GENERATING' ? '生成中' : project.status === 'COMPLETED' ? '已完成' : '已发布'}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3 mb-4">
                    <Badge variant="secondary" className="bg-slate-100 text-slate-600 hover:bg-slate-200 text-xs font-medium px-2 py-0.5 rounded-md">
                      {project.type === 'ARTICLE' ? <FileText className="w-3 h-3 mr-1 inline" /> : null}
                      {project.type === 'VIDEO' ? <Video className="w-3 h-3 mr-1 inline" /> : null}
                      {project.type === 'SCRIPT' ? <BookOpen className="w-3 h-3 mr-1 inline" /> : null}
                      {getTypeLabel(project.type)}
                    </Badge>
                  </div>

                  {project.description ? (
                    <p className="text-sm text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                      {project.description}
                    </p>
                  ) : (
                    <div className="h-10 mb-4" /> // Placeholder space
                  )}

                  <div className="flex items-center text-xs text-slate-400 pt-3 border-t border-slate-50/50 group-hover:border-slate-100 transition-colors">
                    <Clock className="w-3 h-3 mr-1.5" />
                    更新于 {new Date(project.updatedAt).toLocaleDateString('zh-CN')}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>新建项目</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateProject} className="space-y-4">
                <div>
                  <Input
                    placeholder="项目标题"
                    value={newProjectTitle}
                    onChange={(e) => setNewProjectTitle(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <select
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                    value={newProjectType}
                    onChange={(e) => setNewProjectType(e.target.value as any)}
                  >
                    <option value="ARTICLE">文章</option>
                    <option value="VIDEO">视频</option>
                    <option value="SCRIPT">脚本</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)} className="flex-1">
                    取消
                  </Button>
                  <Button type="submit" className="flex-1">
                    创建
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
