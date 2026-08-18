'use client'

import { useState, useRef } from 'react'
import { useAuthStore } from '@/stores/authStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
    Upload, Globe, FileText, X, Loader2, CheckCircle, AlertCircle
} from 'lucide-react'

interface ParsedSource {
    type: 'document' | 'url'
    title: string
    text: string
    summary: string
    metadata: Record<string, any>
}

export default function SourceInput({
    onSourceParsed,
    parsedSource,
    onClear,
}: {
    onSourceParsed: (source: ParsedSource) => void
    parsedSource: ParsedSource | null
    onClear: () => void
}) {
    const { token } = useAuthStore()
    const fileRef = useRef<HTMLInputElement>(null)
    const [url, setUrl] = useState('')
    const [parsing, setParsing] = useState(false)
    const [error, setError] = useState('')
    const [mode, setMode] = useState<'doc' | 'url'>('doc')

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        setError('')
        setParsing(true)

        try {
            const formData = new FormData()
            formData.append('file', file)
            const res = await fetch('/api/article/parse-doc', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
                body: formData,
            })
            const data = await res.json()
            if (data.success) {
                onSourceParsed({
                    type: 'document',
                    title: file.name,
                    text: data.data.text,
                    summary: data.data.summary,
                    metadata: data.data.metadata,
                })
            } else {
                setError(data.error || '解析失败')
            }
        } catch (err) {
            setError('文件上传失败')
        } finally {
            setParsing(false)
            if (fileRef.current) fileRef.current.value = ''
        }
    }

    const handleUrlParse = async () => {
        if (!url.trim()) return
        setError('')
        setParsing(true)
        try {
            const res = await fetch('/api/article/parse-url', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ url: url.trim() }),
            })
            const data = await res.json()
            if (data.success) {
                onSourceParsed({
                    type: 'url',
                    title: data.data.title,
                    text: data.data.text,
                    summary: data.data.summary,
                    metadata: data.data.metadata,
                })
            } else {
                setError(data.error || '解析失败')
            }
        } catch (err) {
            setError('网址解析失败')
        } finally {
            setParsing(false)
        }
    }

    if (parsedSource) {
        return (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="font-medium text-sm text-emerald-800 truncate">{parsedSource.title}</span>
                                <Badge className="bg-emerald-100 text-emerald-700 text-[10px]">
                                    {parsedSource.type === 'document' ? '文档' : '网页'}
                                </Badge>
                            </div>
                            <p className="text-[11px] text-emerald-600 mt-0.5">
                                {parsedSource.metadata.wordCount?.toLocaleString()} 字 · 已解析
                            </p>
                        </div>
                    </div>
                    <button onClick={onClear} className="text-emerald-400 hover:text-emerald-600">
                        <X className="h-4 w-4" />
                    </button>
                </div>
                <p className="text-xs text-slate-500 mt-2 line-clamp-2">{parsedSource.summary}</p>
            </div>
        )
    }

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
                <button onClick={() => setMode('doc')}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${mode === 'doc' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}>
                    <Upload className="h-3 w-3" /> 上传文档
                </button>
                <button onClick={() => setMode('url')}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${mode === 'url' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}>
                    <Globe className="h-3 w-3" /> 解析网址
                </button>
            </div>

            {mode === 'doc' ? (
                <div className="relative">
                    <input ref={fileRef} type="file" onChange={handleFileUpload}
                        accept=".pdf,.docx,.txt,.md,.csv" className="hidden" />
                    <button onClick={() => fileRef.current?.click()} disabled={parsing}
                        className="w-full flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all text-sm text-slate-500">
                        {parsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                        {parsing ? '正在解析文档...' : '点击上传 PDF / DOCX / TXT / MD'}
                    </button>
                </div>
            ) : (
                <div className="flex gap-2">
                    <Input placeholder="输入网址，如 https://example.com/article"
                        value={url} onChange={e => setUrl(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleUrlParse()}
                        className="text-sm h-9" />
                    <Button onClick={handleUrlParse} disabled={parsing || !url.trim()} size="sm" className="h-9 px-4">
                        {parsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
                    </Button>
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2 text-xs text-red-500 px-1">
                    <AlertCircle className="h-3 w-3 flex-shrink-0" /> {error}
                </div>
            )}
        </div>
    )
}
