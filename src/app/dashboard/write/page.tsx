'use client'

import { useEffect, useState, useRef, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
    Sparkles, Save, Send, Image as ImageIcon, Eye, EyeOff,
    Bold, Italic, Heading1, Heading2, Heading3, List, ListOrdered,
    Quote, Code, Link, Minus, Undo2, Redo2, CheckSquare,
    ChevronDown, Loader2, FileText, Copy, Check, RotateCcw,
    BookOpen, PenTool, Settings2
} from 'lucide-react'
import ArticleLibrary from './components/ArticleLibrary'
import LLMStatusPanel from './components/LLMStatusPanel'
import SourceInput from './components/SourceInput'
import ExportButton from './components/ExportButton'

interface LLMProviderInfo {
    id: string; name: string; icon: string; description: string
    models: { id: string; name: string; description: string; maxTokens: number }[]
}

interface PlatformAccountInfo { id: string; accountName: string | null; isActive: boolean }
interface PlatformInfo {
    platform: string; name: string; icon: string; configured: boolean
    accounts: PlatformAccountInfo[]
}

interface ParsedSource {
    type: 'document' | 'url'; title: string; text: string
    summary: string; metadata: Record<string, any>
}

function WritePageContent() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const { token, isAuthenticated } = useAuthStore()
    const editorRef = useRef<HTMLTextAreaElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // 主视图模式: 'library' | 'editor'
    const [viewMode, setViewMode] = useState<'library' | 'editor'>('library')

    // 编辑器状态
    const [title, setTitle] = useState('')
    const [content, setContent] = useState('')
    const [description, setDescription] = useState('')
    const [tags, setTags] = useState('')
    const [projectId, setProjectId] = useState<string | null>(null)
    const [isPreview, setIsPreview] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [savedToast, setSavedToast] = useState(false)

    // AI 生成状态
    const [showAiPanel, setShowAiPanel] = useState(true)
    const [aiPrompt, setAiPrompt] = useState('')
    const [isGenerating, setIsGenerating] = useState(false)
    const [generatedContent, setGeneratedContent] = useState('')

    // 模型选择
    const [providers, setProviders] = useState<LLMProviderInfo[]>([])
    const [selectedProvider, setSelectedProvider] = useState('')
    const [selectedModel, setSelectedModel] = useState('')
    const [showProviderDropdown, setShowProviderDropdown] = useState(false)

    // AI 面板 tab: 'create' | 'source' | 'status'
    const [aiTab, setAiTab] = useState<'create' | 'source' | 'status'>('create')

    // 素材来源
    const [parsedSource, setParsedSource] = useState<ParsedSource | null>(null)

    // 发布状态
    const [showPublishModal, setShowPublishModal] = useState(false)
    const [platforms, setPlatforms] = useState<PlatformInfo[]>([])
    const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
    const [isPublishing, setIsPublishing] = useState(false)
    const [publishResult, setPublishResult] = useState<any>(null)

    // 撤销/重做
    const [undoStack, setUndoStack] = useState<string[]>([])
    const [redoStack, setRedoStack] = useState<string[]>([])

    const fetchProviders = useCallback(async () => {
        try {
            const res = await fetch('/api/article/providers')
            const data = await res.json()
            if (data.success && data.data.length > 0) {
                setProviders(data.data)
                setSelectedProvider(data.data[0].id)
                setSelectedModel(data.data[0].models[0]?.id || '')
            }
        } catch (e) { console.error('Failed to fetch providers:', e) }
    }, [])

    const fetchPlatforms = useCallback(async () => {
        try {
            const res = await fetch('/api/platforms', { headers: { Authorization: `Bearer ${token}` } })
            const data = await res.json()
            if (data.success) setPlatforms(data.data)
        } catch (e) { console.error(e) }
    }, [token])

    const loadProject = useCallback(async (id: string) => {
        try {
            const res = await fetch(`/api/projects/${id}`, { headers: { Authorization: `Bearer ${token}` } })
            const data = await res.json()
            if (data.success) {
                setProjectId(data.data.id); setTitle(data.data.title || '')
                setContent(data.data.content || ''); setDescription(data.data.description || '')
                setTags(data.data.tags || '')
            }
        } catch (e) { console.error(e) }
    }, [token])

    useEffect(() => {
        if (!isAuthenticated || !token) { router.push('/'); return }
        fetchProviders()
        fetchPlatforms()
        const editId = searchParams.get('id')
        if (editId) { void loadProject(editId); setViewMode('editor') }
    }, [isAuthenticated, token, router, searchParams, fetchProviders, fetchPlatforms, loadProject])

    // 后台模型列表同步完成后刷新下拉选项
    useEffect(() => {
        const handler = () => { void fetchProviders() }
        window.addEventListener('llm-catalog-synced', handler)
        return () => window.removeEventListener('llm-catalog-synced', handler)
    }, [fetchProviders])

    const handleEdit = (id: string) => {
        if (id) {
            loadProject(id)
            window.history.pushState(null, '', `/dashboard/write?id=${id}`)
        } else {
            setProjectId(null); setTitle(''); setContent(''); setDescription(''); setTags('')
            setParsedSource(null); setGeneratedContent('')
            window.history.pushState(null, '', '/dashboard/write')
        }
        setViewMode('editor')
    }

    // ============= AI 文章生成 =============
    const handleGenerate = async () => {
        if (!aiPrompt.trim() || isGenerating) return
        setIsGenerating(true); setGeneratedContent('')
        try {
            const res = await fetch('/api/article/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    provider: selectedProvider, model: selectedModel,
                    description: aiPrompt, projectId,
                    sourceContent: parsedSource?.text,
                    sourceType: parsedSource?.type,
                }),
            })
            const data = await res.json()
            if (data.success) setGeneratedContent(data.data.content)
            else alert(data.error || '生成失败')
        } catch (e) { alert('AI 服务调用失败') }
        finally { setIsGenerating(false) }
    }

    const handleApplyGenerated = () => {
        if (!generatedContent) return; pushUndo(); setContent(generatedContent)
        const firstLine = generatedContent.split('\n')[0]
        if (firstLine.startsWith('#') && !title) setTitle(firstLine.replace(/^#+\s*/, ''))
        setShowAiPanel(false)
    }

    const handleAppendGenerated = () => {
        if (!generatedContent) return; pushUndo()
        setContent(prev => prev ? prev + '\n\n' + generatedContent : generatedContent)
    }

    // ============= 编辑器工具栏 =============
    const pushUndo = () => { setUndoStack(prev => [...prev.slice(-20), content]); setRedoStack([]) }

    const handleUndo = () => {
        if (undoStack.length === 0) return
        setRedoStack(r => [...r, content]); setContent(undoStack[undoStack.length - 1])
        setUndoStack(u => u.slice(0, -1))
    }

    const handleRedo = () => {
        if (redoStack.length === 0) return
        setUndoStack(u => [...u, content]); setContent(redoStack[redoStack.length - 1])
        setRedoStack(r => r.slice(0, -1))
    }

    const insertMarkdown = (before: string, after: string = '', placeholder: string = '') => {
        const textarea = editorRef.current; if (!textarea) return; pushUndo()
        const start = textarea.selectionStart, end = textarea.selectionEnd
        const selected = content.substring(start, end) || placeholder
        setContent(content.substring(0, start) + before + selected + after + content.substring(end))
        setTimeout(() => { textarea.focus(); textarea.setSelectionRange(start + before.length, start + before.length + selected.length) }, 0)
    }

    const toolbarActions = [
        { icon: Bold, label: '粗体', action: () => insertMarkdown('**', '**', '粗体文字') },
        { icon: Italic, label: '斜体', action: () => insertMarkdown('*', '*', '斜体文字') },
        { separator: true },
        { icon: Heading1, label: 'H1', action: () => insertMarkdown('# ', '\n', '一级标题') },
        { icon: Heading2, label: 'H2', action: () => insertMarkdown('## ', '\n', '二级标题') },
        { icon: Heading3, label: 'H3', action: () => insertMarkdown('### ', '\n', '三级标题') },
        { separator: true },
        { icon: List, label: '无序列表', action: () => insertMarkdown('- ', '\n', '列表项') },
        { icon: ListOrdered, label: '有序列表', action: () => insertMarkdown('1. ', '\n', '列表项') },
        { icon: CheckSquare, label: '任务', action: () => insertMarkdown('- [ ] ', '\n', '任务') },
        { separator: true },
        { icon: Quote, label: '引用', action: () => insertMarkdown('> ', '\n', '引用文字') },
        { icon: Code, label: '代码', action: () => insertMarkdown('`', '`', 'code') },
        { icon: Link, label: '链接', action: () => insertMarkdown('[', '](url)', '链接文字') },
        { icon: Minus, label: '分割线', action: () => insertMarkdown('\n---\n', '') },
        { icon: ImageIcon, label: '图片', action: () => fileInputRef.current?.click() },
    ]

    // ============= 图片上传 =============
    const uploadImage = async (file: File): Promise<string | null> => {
        const formData = new FormData(); formData.append('file', file)
        try {
            const res = await fetch('/api/article/upload', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: formData })
            const data = await res.json()
            return data.success ? data.data.url : null
        } catch { return null }
    }

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files; if (!files) return
        for (const file of Array.from(files)) {
            const url = await uploadImage(file)
            if (url) insertMarkdown(`\n![${file.name}](${url})\n`, '')
        }
        e.target.value = ''
    }

    const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        for (const item of Array.from(e.clipboardData.items)) {
            if (item.type.startsWith('image/')) {
                e.preventDefault(); const file = item.getAsFile()
                if (file) { const url = await uploadImage(file); if (url) { pushUndo(); const pos = editorRef.current?.selectionStart || 0; setContent(prev => prev.substring(0, pos) + `\n![粘贴图片](${url})\n` + prev.substring(pos)) } }
                break
            }
        }
    }

    // ============= 保存文章 =============
    const handleSave = async () => {
        if (!title.trim()) { alert('请输入文章标题'); return }
        setIsSaving(true)
        try {
            const res = await fetch('/api/article/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ id: projectId, title, content, description, tags }),
            })
            const data = await res.json()
            if (data.success) {
                if (!projectId) { setProjectId(data.data.id); window.history.replaceState(null, '', `/dashboard/write?id=${data.data.id}`) }
                setSavedToast(true); setTimeout(() => setSavedToast(false), 2000)
            } else alert(data.error || '保存失败')
        } catch { alert('保存失败') }
        finally { setIsSaving(false) }
    }

    // ============= 发布文章 =============
    const handlePublish = async () => {
        if (!projectId) { alert('请先保存文章'); return }
        if (selectedPlatforms.length === 0) { alert('请选择发布平台'); return }
        setIsPublishing(true); setPublishResult(null)
        try {
            const res = await fetch('/api/publish', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ projectId, platforms: selectedPlatforms, title, content, tags: tags ? tags.split(',').map(t => t.trim()) : [] }),
            })
            const data = await res.json()
            if (data.success) setPublishResult(data.data)
            else alert(data.error || '发布失败')
        } catch { alert('发布失败') }
        finally { setIsPublishing(false) }
    }

    // ============= Markdown 预览 =============
    const renderMarkdown = (md: string): string => {
        if (!md) return '<p class="text-slate-400 italic">暂无内容 ...</p>'
        return md
            .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre class="bg-slate-900 text-slate-100 rounded-xl p-4 my-4 overflow-x-auto text-sm font-mono"><code>$2</code></pre>')
            .replace(/`([^`]+)`/g, '<code class="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded text-sm font-mono">$1</code>')
            .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="max-w-full rounded-xl my-4 shadow-sm border border-slate-100" />')
            .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" class="text-indigo-600 hover:text-indigo-800 underline decoration-indigo-300">$1</a>')
            .replace(/^### (.+)$/gm, '<h3 class="text-lg font-bold text-slate-800 mt-6 mb-3">$1</h3>')
            .replace(/^## (.+)$/gm, '<h2 class="text-xl font-bold text-slate-900 mt-8 mb-4 pb-2 border-b border-slate-100">$1</h2>')
            .replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold text-slate-900 mt-8 mb-4">$1</h1>')
            .replace(/\*\*(.+?)\*\*/g, '<strong class="font-bold text-slate-900">$1</strong>')
            .replace(/\*(.+?)\*/g, '<em class="italic">$1</em>')
            .replace(/^---$/gm, '<hr class="my-8 border-slate-200" />')
            .replace(/^> (.+)$/gm, '<blockquote class="border-l-4 border-indigo-400 bg-indigo-50/50 pl-4 py-2 my-4 text-slate-700 italic rounded-r-lg">$1</blockquote>')
            .replace(/^- \[x\] (.+)$/gm, '<div class="flex items-center gap-2 my-1"><input type="checkbox" checked disabled class="rounded" /><span class="line-through text-slate-400">$1</span></div>')
            .replace(/^- \[ \] (.+)$/gm, '<div class="flex items-center gap-2 my-1"><input type="checkbox" disabled class="rounded" /><span>$1</span></div>')
            .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc text-slate-700 my-1">$1</li>')
            .replace(/^\d+\. (.+)$/gm, '<li class="ml-4 list-decimal text-slate-700 my-1">$1</li>')
            .replace(/^(?!<[a-z])((?!^\s*$).+)$/gm, '<p class="text-slate-700 leading-relaxed my-2">$1</p>')
    }

    const currentProvider = providers.find(p => p.id === selectedProvider)
    const currentModels = currentProvider?.models || []
    const wordCount = content.replace(/\s/g, '').length
    const lineCount = content.split('\n').length

    // ============= 文章库视图 =============
    if (viewMode === 'library') {
        return (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center gap-3 mb-6">
                    <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-sm shadow-indigo-200">
                        <BookOpen className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900 tracking-tight">文章创作工作台</h1>
                        <p className="text-xs text-slate-400">管理文章 · AI 辅助创作 · 多格式导出</p>
                    </div>
                </div>
                <ArticleLibrary onEdit={handleEdit} />
            </div>
        )
    }

    // ============= 编辑器视图 =============
    return (
        <div className="h-[calc(100vh-8rem)] flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* 顶部标题栏 */}
            <div className="flex items-center justify-between mb-4 flex-shrink-0">
                <div className="flex items-center gap-3">
                    <button onClick={() => setViewMode('library')} className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-sm shadow-indigo-200 hover:scale-105 transition-transform">
                        <PenTool className="h-5 w-5 text-white" />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900 tracking-tight">文章创作工作台</h1>
                        <p className="text-xs text-slate-400">AI 辅助创作 · Markdown 编辑 · 一键发布</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {savedToast && (<Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 animate-in fade-in"><Check className="h-3 w-3 mr-1" /> 已保存</Badge>)}
                    <Button variant="outline" size="sm" onClick={() => setViewMode('library')}>
                        <BookOpen className="h-4 w-4 mr-1" /> 文章库
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setShowAiPanel(!showAiPanel)}
                        className={showAiPanel ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : ''}>
                        <Sparkles className="h-4 w-4 mr-1" /> AI 助手
                    </Button>
                    <ExportButton title={title} content={content} />
                    <Button variant="outline" size="sm" onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />} 保存
                    </Button>
                    <Button size="sm" onClick={() => { if (!projectId) { alert('请先保存文章'); return }; setShowPublishModal(true) }}
                        className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-sm shadow-indigo-200">
                        <Send className="h-4 w-4 mr-1" /> 发布
                    </Button>
                </div>
            </div>

            {/* 主内容区 */}
            <div className="flex-1 flex gap-4 min-h-0">
                {/* AI 助手面板 */}
                {showAiPanel && (
                    <div className="w-[400px] flex-shrink-0 flex flex-col gap-4">
                        {/* AI 面板 Tab 切换 */}
                        <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
                            {([['create', '✨ 创作', Sparkles], ['source', '📄 素材', FileText], ['status', '⚙️ 模型', Settings2]] as const).map(([key, label]) => (
                                <button key={key} onClick={() => setAiTab(key)}
                                    className={`flex-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${aiTab === key ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}>
                                    {label}
                                </button>
                            ))}
                        </div>

                        {aiTab === 'status' && <LLMStatusPanel />}

                        {aiTab === 'source' && (
                            <Card className="border-none shadow-sm ring-1 ring-slate-100 bg-white">
                                <CardContent className="p-4">
                                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">参考素材</div>
                                    <SourceInput onSourceParsed={setParsedSource} parsedSource={parsedSource} onClear={() => setParsedSource(null)} />
                                    {parsedSource && (
                                        <p className="text-xs text-slate-400 mt-3">💡 切换到「创作」Tab，AI 将基于此素材生成文章</p>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {aiTab === 'create' && (
                            <>
                                {/* 模型选择 */}
                                <Card className="border-none shadow-sm ring-1 ring-slate-100 bg-white">
                                    <CardContent className="p-4">
                                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">模型选择</div>
                                        <div className="relative mb-3">
                                            <button className="w-full flex items-center justify-between h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm hover:border-indigo-300 transition-colors"
                                                onClick={() => setShowProviderDropdown(!showProviderDropdown)}>
                                                <span className="flex items-center gap-2">
                                                    <span>{currentProvider?.icon}</span>
                                                    <span className="font-medium">{currentProvider?.name || '选择模型厂商'}</span>
                                                </span>
                                                <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${showProviderDropdown ? 'rotate-180' : ''}`} />
                                            </button>
                                            {showProviderDropdown && (
                                                <div className="absolute z-40 top-11 left-0 right-0 bg-white rounded-xl border border-slate-200 shadow-xl p-2 max-h-72 overflow-y-auto">
                                                    {providers.map(p => (
                                                        <button key={p.id} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${selectedProvider === p.id ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-50'}`}
                                                            onClick={() => { setSelectedProvider(p.id); setSelectedModel(p.models[0]?.id || ''); setShowProviderDropdown(false) }}>
                                                            <span className="text-lg">{p.icon}</span>
                                                            <div><div className="font-medium text-sm">{p.name}</div><div className="text-xs text-slate-400">{p.description}</div></div>
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                        <div className="space-y-1.5">
                                            {currentModels.map(m => (
                                                <button key={m.id} className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all ${selectedModel === m.id ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200' : 'hover:bg-slate-50 text-slate-600'}`}
                                                    onClick={() => setSelectedModel(m.id)}>
                                                    <span className="font-medium">{m.name}</span>
                                                    <span className="text-xs text-slate-400">{m.description}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* 素材提示 */}
                                {parsedSource && (
                                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 flex items-center gap-2">
                                        <FileText className="h-4 w-4 text-indigo-500 flex-shrink-0" />
                                        <span className="text-xs text-indigo-700">将基于「{parsedSource.title}」生成文章</span>
                                    </div>
                                )}

                                {/* AI 生成输入 */}
                                <Card className="border-none shadow-sm ring-1 ring-slate-100 bg-white flex-1 flex flex-col">
                                    <CardContent className="p-4 flex flex-col flex-1">
                                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">AI 创作指令</div>
                                        <Textarea
                                            placeholder={parsedSource
                                                ? `基于上传的素材，描述你想要创作的文章...\n\n例如：\n• 用通俗的语言改写成博客文章\n• 提取核心观点并加入自己的分析\n• 写一篇小红书风格的总结笔记`
                                                : `描述你想要创作的文章...\n\n例如：\n• 写一篇关于AI在自媒体领域应用的深度分析文章\n• 创作一篇小红书风格的旅行分享笔记\n• 为B站up主写一篇科普视频的文案脚本`}
                                            value={aiPrompt} onChange={e => setAiPrompt(e.target.value)}
                                            className="flex-1 min-h-[120px] resize-none text-sm border-slate-200 focus:ring-indigo-500/20" />
                                        <Button className="mt-3 w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-sm"
                                            onClick={handleGenerate} disabled={isGenerating || !aiPrompt.trim()}>
                                            {isGenerating ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />AI 正在创作中...</>) : (<><Sparkles className="h-4 w-4 mr-2" />开始生成文章</>)}
                                        </Button>

                                        {generatedContent && (
                                            <div className="mt-4 space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">✨ AI 生成完成</span>
                                                    <span className="text-xs text-slate-400">{generatedContent.replace(/\s/g, '').length} 字</span>
                                                </div>
                                                <div className="max-h-[200px] overflow-y-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-600 border border-slate-100">
                                                    <pre className="whitespace-pre-wrap font-sans">{generatedContent.slice(0, 500)}{generatedContent.length > 500 ? '...' : ''}</pre>
                                                </div>
                                                <div className="flex gap-2">
                                                    <Button size="sm" onClick={handleApplyGenerated} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white">
                                                        <RotateCcw className="h-3 w-3 mr-1" /> 替换编辑器
                                                    </Button>
                                                    <Button size="sm" variant="outline" onClick={handleAppendGenerated} className="flex-1 border-indigo-200 text-indigo-600 hover:bg-indigo-50">
                                                        <Copy className="h-3 w-3 mr-1" /> 追加内容
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </>
                        )}
                    </div>
                )}

                {/* 编辑器主区域 */}
                <div className="flex-1 flex flex-col min-w-0">
                    <div className="mb-3 flex-shrink-0">
                        <Input placeholder="输入文章标题 ..." value={title} onChange={e => setTitle(e.target.value)}
                            className="h-12 text-xl font-bold border-none shadow-sm ring-1 ring-slate-100 bg-white placeholder:text-slate-300 focus:ring-indigo-200 px-5 rounded-xl" />
                    </div>
                    <div className="flex gap-3 mb-3 flex-shrink-0">
                        <Input placeholder="标签 (逗号分隔, 如: AI,自媒体,创业)" value={tags} onChange={e => setTags(e.target.value)}
                            className="h-9 text-sm border-none shadow-sm ring-1 ring-slate-100 bg-white placeholder:text-slate-300 focus:ring-indigo-200 rounded-lg" />
                        <Input placeholder="简要描述 (选填)" value={description} onChange={e => setDescription(e.target.value)}
                            className="h-9 text-sm border-none shadow-sm ring-1 ring-slate-100 bg-white placeholder:text-slate-300 focus:ring-indigo-200 rounded-lg" />
                    </div>

                    <Card className="flex-1 border-none shadow-sm ring-1 ring-slate-100 bg-white flex flex-col min-h-0 rounded-xl overflow-hidden">
                        {/* 工具栏 */}
                        <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100 bg-slate-50/50 flex-shrink-0">
                            <div className="flex items-center gap-0.5 flex-wrap">
                                <button onClick={handleUndo} className="p-1.5 rounded-md hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition-colors" title="撤销"><Undo2 className="h-4 w-4" /></button>
                                <button onClick={handleRedo} className="p-1.5 rounded-md hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition-colors mr-1" title="重做"><Redo2 className="h-4 w-4" /></button>
                                {toolbarActions.map((action, idx) => {
                                    if ('separator' in action) return <div key={idx} className="w-px h-5 bg-slate-200 mx-1" />
                                    const Icon = action.icon
                                    return (<button key={idx} onClick={action.action} className="p-1.5 rounded-md hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition-colors" title={action.label}><Icon className="h-4 w-4" /></button>)
                                })}
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-400">{wordCount} 字 · {lineCount} 行</span>
                                <button onClick={() => setIsPreview(!isPreview)} className={`p-1.5 rounded-md transition-colors ${isPreview ? 'bg-indigo-100 text-indigo-600' : 'hover:bg-slate-200/60 text-slate-400'}`} title={isPreview ? '编辑模式' : '预览模式'}>
                                    {isPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-hidden">
                            {isPreview ? (
                                <div className="h-full overflow-y-auto px-8 py-6" dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }} />
                            ) : (
                                <textarea ref={editorRef} value={content} onChange={e => setContent(e.target.value)}
                                    onPaste={handlePaste} onDragOver={e => e.preventDefault()}
                                    placeholder={"在这里开始写作...\n\n支持 Markdown 语法：\n# 标题   **粗体**   *斜体*   > 引用\n- 列表    1. 有序列表   [链接](url)   ![图片](url)\n\n💡 提示：可以直接粘贴或拖拽图片到编辑器中"}
                                    className="w-full h-full resize-none px-8 py-6 text-[15px] leading-relaxed font-mono text-slate-800 placeholder:text-slate-300 focus:outline-none bg-transparent" spellCheck={false} />
                            )}
                        </div>
                        <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" multiple className="hidden" />
                    </Card>
                </div>
            </div>

            {/* 发布弹窗 */}
            {showPublishModal && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
                    <Card className="w-full max-w-xl mx-4 shadow-2xl border-none">
                        <CardHeader className="border-b border-slate-100">
                            <CardTitle className="flex items-center gap-2"><Send className="h-5 w-5 text-indigo-600" /> 发布文章到平台</CardTitle>
                            <CardDescription>选择要发布的平台，支持一键发布到所有已配置的平台</CardDescription>
                        </CardHeader>
                        <CardContent className="p-6">
                            {publishResult ? (
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 mb-4">
                                        <div className={`h-10 w-10 rounded-full flex items-center justify-center ${publishResult.summary.failed === 0 ? 'bg-emerald-50' : 'bg-amber-50'}`}>
                                            {publishResult.summary.failed === 0 ? <Check className="h-5 w-5 text-emerald-600" /> : <span className="text-amber-600 text-lg">⚠️</span>}
                                        </div>
                                        <div><div className="font-bold text-slate-900">发布完成</div><div className="text-sm text-slate-500">成功 {publishResult.summary.success} 个，失败 {publishResult.summary.failed} 个</div></div>
                                    </div>
                                    <Button className="w-full mt-4" onClick={() => { setShowPublishModal(false); setPublishResult(null) }}>完成</Button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium text-slate-700">选择发布平台</span>
                                        <Button variant="outline" size="sm" onClick={() => {
                                            const ids = platforms.filter(p => p.configured).flatMap(p => p.accounts.filter(a => a.isActive).map(a => a.id))
                                            setSelectedPlatforms(ids)
                                        }} className="text-indigo-600 border-indigo-200 hover:bg-indigo-50">全选已配置</Button>
                                    </div>
                                    <div className="space-y-3 max-h-[300px] overflow-y-auto">
                                        {platforms.map(platform => (
                                            <div key={platform.platform}>
                                                {platform.configured ? platform.accounts.map(account => (
                                                    <label key={account.id} className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${selectedPlatforms.includes(account.id) ? 'border-indigo-300 bg-indigo-50/50 ring-1 ring-indigo-200' : 'border-slate-200 hover:border-slate-300'}`}>
                                                        <div className="flex items-center gap-3">
                                                            <input type="checkbox" checked={selectedPlatforms.includes(account.id)} onChange={() => setSelectedPlatforms(prev => prev.includes(account.id) ? prev.filter(id => id !== account.id) : [...prev, account.id])} className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                                                            <span className="text-xl">{platform.icon}</span>
                                                            <div><div className="font-medium text-sm text-slate-800">{platform.name}</div><div className="text-xs text-slate-400">{account.accountName || '默认账号'}</div></div>
                                                        </div>
                                                    </label>
                                                )) : (
                                                    <div className="flex items-center justify-between p-3 rounded-xl border border-dashed border-slate-200 opacity-60">
                                                        <div className="flex items-center gap-3"><span className="text-xl">{platform.icon}</span><div><div className="font-medium text-sm text-slate-500">{platform.name}</div><div className="text-xs text-slate-400">未配置</div></div></div>
                                                        <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard/settings')} className="text-xs">去配置</Button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex gap-3 pt-4 border-t border-slate-100">
                                        <Button variant="outline" className="flex-1" onClick={() => { setShowPublishModal(false); setPublishResult(null) }}>取消</Button>
                                        <Button className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white" onClick={handlePublish} disabled={isPublishing || selectedPlatforms.length === 0}>
                                            {isPublishing ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />发布中...</>) : (<><Send className="h-4 w-4 mr-2" />发布到 {selectedPlatforms.length} 个平台</>)}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    )
}

export default function WritePage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-indigo-500" /></div>}>
            <WritePageContent />
        </Suspense>
    )
}
