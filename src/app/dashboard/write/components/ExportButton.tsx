'use client'

import { useState } from 'react'
import { useAuthStore } from '@/stores/authStore'
import { Button } from '@/components/ui/button'
import { Download, Loader2, FileText, Code, Type, FileType } from 'lucide-react'

const FORMATS = [
    { id: 'markdown', label: 'Markdown (.md)', icon: FileText },
    { id: 'html', label: 'HTML 网页', icon: Code },
    { id: 'txt', label: '纯文本 (.txt)', icon: Type },
    { id: 'pdf', label: 'PDF (打印)', icon: FileType },
]

export default function ExportButton({ title, content }: { title: string; content: string }) {
    const { token } = useAuthStore()
    const [open, setOpen] = useState(false)
    const [exporting, setExporting] = useState('')

    const handleExport = async (format: string) => {
        if (!content.trim()) { alert('文章内容为空'); return }
        setExporting(format)
        try {
            const res = await fetch('/api/article/export', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ title, content, format }),
            })
            if (format === 'pdf') {
                const html = await res.text()
                const w = window.open('', '_blank')
                if (w) { w.document.write(html); w.document.close() }
            } else {
                const blob = await res.blob()
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = `${(title || '文章').slice(0, 30)}.${format === 'markdown' ? 'md' : format}`
                a.click()
                URL.revokeObjectURL(url)
            }
        } catch { alert('导出失败') }
        finally { setExporting(''); setOpen(false) }
    }

    return (
        <div className="relative">
            <Button variant="outline" size="sm" onClick={() => setOpen(!open)}>
                <Download className="h-4 w-4 mr-1" /> 导出
            </Button>
            {open && (
                <>
                    <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
                    <div className="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-xl border p-1.5 z-40 min-w-[180px]">
                        {FORMATS.map(f => (
                            <button key={f.id} onClick={() => handleExport(f.id)} disabled={!!exporting}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50">
                                {exporting === f.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <f.icon className="h-4 w-4 text-slate-400" />}
                                {f.label}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </div>
    )
}
