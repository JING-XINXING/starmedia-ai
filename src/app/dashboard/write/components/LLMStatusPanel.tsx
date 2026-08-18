'use client'

import { useState } from 'react'
import { useAuthStore } from '@/stores/authStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Loader2, Wifi, WifiOff, CheckCircle, XCircle, Zap } from 'lucide-react'

interface ProviderStatus {
    id: string; name: string; icon: string; description: string
    hasEnvKey: boolean; hasUserKey: boolean; isOllama: boolean
    envKeyName: string; modelsCount: number
}

interface TestResult {
    success: boolean; latencyMs?: number; error?: string; providerId: string
}

export default function LLMStatusPanel() {
    const { token } = useAuthStore()
    const [providers, setProviders] = useState<ProviderStatus[]>([])
    const [loading, setLoading] = useState(false)
    const [testing, setTesting] = useState<string | null>(null)
    const [results, setResults] = useState<Record<string, TestResult>>({})
    const [loaded, setLoaded] = useState(false)

    const fetchStatus = async () => {
        setLoading(true)
        try {
            const res = await fetch('/api/article/test-llm', {
                headers: { Authorization: `Bearer ${token}` },
            })
            const data = await res.json()
            if (data.success) { setProviders(data.data); setLoaded(true) }
        } catch (e) { console.error(e) }
        finally { setLoading(false) }
    }

    const testProvider = async (providerId: string) => {
        setTesting(providerId)
        try {
            const res = await fetch('/api/article/test-llm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ providerId }),
            })
            const data = await res.json()
            if (data.success) {
                setResults(prev => ({ ...prev, [providerId]: data.data }))
            }
        } catch (e) { console.error(e) }
        finally { setTesting(null) }
    }

    const testAll = async () => {
        for (const p of providers) {
            await testProvider(p.id)
        }
    }

    if (!loaded) {
        return (
            <Card className="border-none shadow-sm ring-1 ring-slate-100">
                <CardContent className="p-6 text-center">
                    <Zap className="h-10 w-10 mx-auto text-indigo-400 mb-3" />
                    <p className="text-slate-500 mb-4 text-sm">查看已配置的大模型 API Key 状态和连通性测试</p>
                    <Button onClick={fetchStatus} disabled={loading}>
                        {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Wifi className="h-4 w-4 mr-2" />}
                        加载模型状态
                    </Button>
                </CardContent>
            </Card>
        )
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">模型连通性</span>
                <Button variant="outline" size="sm" onClick={testAll} disabled={!!testing}>
                    {testing ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Wifi className="h-3 w-3 mr-1" />}
                    全部测试
                </Button>
            </div>

            {providers.map(p => {
                const result = results[p.id]
                const hasKey = p.hasEnvKey || p.hasUserKey || p.isOllama
                return (
                    <div key={p.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-white hover:border-slate-200 transition-all">
                        <div className="flex items-center gap-3 min-w-0">
                            <span className="text-lg">{p.icon}</span>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="font-medium text-sm text-slate-800">{p.name}</span>
                                    {hasKey ? (
                                        <Badge className="bg-emerald-50 text-emerald-600 border-emerald-200 text-[10px] px-1.5">
                                            {p.isOllama ? '本地' : p.hasEnvKey ? 'ENV' : 'DB'}
                                        </Badge>
                                    ) : (
                                        <Badge className="bg-slate-100 text-slate-400 text-[10px] px-1.5">未配置</Badge>
                                    )}
                                </div>
                                <div className="text-[11px] text-slate-400">{p.modelsCount} 个模型</div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            {result && (
                                result.success ? (
                                    <span className="flex items-center gap-1 text-xs text-emerald-600">
                                        <CheckCircle className="h-3.5 w-3.5" />
                                        {result.latencyMs}ms
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1 text-xs text-red-500" title={result.error}>
                                        <XCircle className="h-3.5 w-3.5" />
                                        失败
                                    </span>
                                )
                            )}
                            <Button variant="ghost" size="sm" onClick={() => testProvider(p.id)}
                                disabled={testing === p.id || !hasKey} className="h-7 px-2">
                                {testing === p.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wifi className="h-3 w-3" />}
                            </Button>
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
