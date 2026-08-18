'use client'

import { useState, useEffect } from 'react'
import { useAuthStore } from '@/stores/authStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
    Search, Trash2, Edit3, Clock, FileText, Loader2, Sparkles,
    Download, Eye, Plus
} from 'lucide-react'

interface Article {
    id: string; title: string; status: string; description: string
    tags: string; summary: string; wordCount: number
    content: string; createdAt: string; updatedAt: string
}

export default function ArticleLibrary({ onEdit }: { onEdit: (id: string) => void }) {
    const { token } = useAuthStore()
    const [articles, setArticles] = useState<Article[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [creating, setCreating] = useState(false)

    const fetchArticles = async () => {
        setLoading(true)
        try {
            const params = new URLSearchParams({ pageSize: '50' })
            if (search) params.set('search', search)
            const res = await fetch(`/api/article/list?${params}`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            const data = await res.json()
            if (data.success) setArticles(data.data.articles)
        } catch (e) { console.error(e) }
        finally { setLoading(false) }
    }

    useEffect(() => { fetchArticles() }, [])

    const handleSearch = (e: React.FormEvent) => { e.preventDefault(); fetchArticles() }

    const handleCreateDemo = async () => {
        setCreating(true)
        try {
            const res = await fetch('/api/article/demo', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
            })
            const data = await res.json()
            if (data.success) fetchArticles()
            else alert(data.error)
        } catch (e) { alert('创建失败') }
        finally { setCreating(false) }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('确定要删除这篇文章吗？')) return
        try {
            const res = await fetch('/api/article/list', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ id }),
            })
            const data = await res.json()
            if (data.success) setArticles(prev => prev.filter(a => a.id !== id))
        } catch (e) { alert('删除失败') }
    }

    const handleExport = async (article: Article, format: string) => {
        try {
            const res = await fetch('/api/article/export', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ title: article.title, content: article.content, format }),
            })
            if (format === 'pdf') {
                const html = await res.text()
                const w = window.open('', '_blank')
                if (w) { w.document.write(html); w.document.close() }
                return
            }
            const blob = await res.blob()
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `${article.title.slice(0, 30)}.${format === 'markdown' ? 'md' : format}`
            a.click()
            URL.revokeObjectURL(url)
        } catch (e) { alert('导出失败') }
    }

    const statusMap: Record<string, { label: string; color: string }> = {
        DRAFT: { label: '草稿', color: 'bg-slate-100 text-slate-600' },
        COMPLETED: { label: '已完成', color: 'bg-emerald-50 text-emerald-700' },
        PUBLISHED: { label: '已发布', color: 'bg-indigo-50 text-indigo-700' },
        GENERATING: { label: '生成中', color: 'bg-amber-50 text-amber-700' },
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
                <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 max-w-md">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input placeholder="搜索文章标题、标签..." value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="pl-9 h-9 text-sm" />
                    </div>
                    <Button type="submit" variant="outline" size="sm">搜索</Button>
                </form>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleCreateDemo} disabled={creating}>
                        {creating ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
                        生成 Demo 文章
                    </Button>
                    <Button size="sm" onClick={() => onEdit('')}
                        className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
                        <Plus className="h-4 w-4 mr-1" /> 新建文章
                    </Button>
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
                </div>
            ) : articles.length === 0 ? (
                <div className="text-center py-20">
                    <FileText className="h-12 w-12 mx-auto text-slate-300 mb-4" />
                    <p className="text-slate-500 mb-4">暂无文章，开始创作吧！</p>
                    <div className="flex gap-3 justify-center">
                        <Button onClick={() => onEdit('')}>新建文章</Button>
                        <Button variant="outline" onClick={handleCreateDemo}>生成 Demo</Button>
                    </div>
                </div>
            ) : (
                <div className="grid gap-3">
                    {articles.map(article => (
                        <Card key={article.id} className="border-none shadow-sm ring-1 ring-slate-100 hover:ring-indigo-200 transition-all group">
                            <CardContent className="p-4">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className="font-bold text-slate-900 truncate">{article.title}</h3>
                                            <Badge className={statusMap[article.status]?.color || ''}>
                                                {statusMap[article.status]?.label || article.status}
                                            </Badge>
                                        </div>
                                        <p className="text-sm text-slate-500 line-clamp-2 mb-2">{article.summary}</p>
                                        <div className="flex items-center gap-3 text-xs text-slate-400">
                                            <span className="flex items-center gap-1">
                                                <Clock className="h-3 w-3" />
                                                {new Date(article.updatedAt).toLocaleDateString('zh-CN')}
                                            </span>
                                            <span>{article.wordCount} 字</span>
                                            {article.tags && article.tags.split(',').slice(0, 3).map(t => (
                                                <Badge key={t} variant="secondary" className="text-xs px-1.5 py-0">
                                                    {t.trim()}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button variant="ghost" size="sm" onClick={() => onEdit(article.id)} title="编辑">
                                            <Edit3 className="h-4 w-4" />
                                        </Button>
                                        <div className="relative group/export">
                                            <Button variant="ghost" size="sm" title="导出">
                                                <Download className="h-4 w-4" />
                                            </Button>
                                            <div className="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-xl border p-1 hidden group-hover/export:block z-20 min-w-[120px]">
                                                {['markdown', 'html', 'txt', 'pdf'].map(f => (
                                                    <button key={f} onClick={() => handleExport(article, f)}
                                                        className="block w-full text-left px-3 py-1.5 text-sm hover:bg-slate-50 rounded">
                                                        {f.toUpperCase()}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <Button variant="ghost" size="sm" onClick={() => handleDelete(article.id)}
                                            className="text-red-500 hover:text-red-700 hover:bg-red-50" title="删除">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
