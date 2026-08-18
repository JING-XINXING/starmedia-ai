'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'
import { triggerModelCatalogSyncIfNeeded, clearModelCatalogSyncDay } from '@/lib/modelCatalogSync'
import { cn } from '@/lib/utils'
import {
    LayoutDashboard,
    FolderOpen,
    Film,
    Sparkles,
    Share2,
    Settings,
    LogOut,
    Menu,
    X,
    Bell,
    Search,
    Zap,
    PenTool,
} from 'lucide-react'

const navigation = [
    { name: '概览', href: '/dashboard', icon: LayoutDashboard },
    { name: '文章创作', href: '/dashboard/write', icon: PenTool },
    { name: '我的项目', href: '/dashboard/projects', icon: FolderOpen },
    { name: '视频工作流', href: '/dashboard/video', icon: Sparkles },
    { name: '素材中心', href: '/dashboard/assets', icon: Film },
    { name: '多平台发布', href: '/dashboard/publish', icon: Share2 },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const router = useRouter()
    const { logout, user, isAuthenticated, token } = useAuthStore()
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const [isClient, setIsClient] = useState(false)

    useEffect(() => {
        setIsClient(true)
        if (!isAuthenticated) {
            router.push('/')
        }
    }, [isAuthenticated, router])

    // 每日首次进入控制台：在已登录时同步模型列表（与登录页成功后的同步二选一由 localStorage 去重）
    useEffect(() => {
        if (!isAuthenticated || !token) return
        void triggerModelCatalogSyncIfNeeded(token)
    }, [isAuthenticated, token])

    if (!isClient) return null

    const handleLogout = () => {
        clearModelCatalogSyncDay()
        logout()
        router.push('/')
    }

    return (
        <div className="min-h-screen bg-slate-50/50 text-slate-900 flex overflow-hidden">
            {/* Mobile sidebar backdrop */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden transition-opacity"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={cn(
                    "fixed inset-y-0 left-0 z-50 w-72 bg-white/80 backdrop-blur-xl border-r border-slate-200/60 shadow-[4px_0_24px_rgba(0,0,0,0.02)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:static lg:translate-x-0 flex flex-col",
                    sidebarOpen ? "translate-x-0" : "-translate-x-full"
                )}
            >
                <div className="h-16 flex items-center px-6 border-b border-slate-100">
                    <div className="flex items-center gap-2.5 text-indigo-600">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 shadow-sm shadow-indigo-200">
                            <Zap className="h-4 w-4 fill-white text-white" />
                        </div>
                        <span className="text-xl font-bold tracking-tight text-slate-900">StarMedia</span>
                    </div>
                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="ml-auto lg:hidden text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1.5 rounded-lg transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4 px-2">
                        核心功能
                    </div>
                    {navigation.map((item) => {
                        const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={cn(
                                    "group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 relative",
                                    isActive
                                        ? "bg-indigo-50/80 text-indigo-700 shadow-sm shadow-indigo-100/50 ring-1 ring-indigo-500/10"
                                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                                )}
                            >
                                {isActive && (
                                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-indigo-500 rounded-r-full" />
                                )}
                                <item.icon
                                    className={cn(
                                        "mr-3 flex-shrink-0 h-5 w-5 transition-colors duration-200",
                                        isActive ? "text-indigo-600" : "text-slate-400 group-hover:text-slate-500"
                                    )}
                                />
                                {item.name}
                            </Link>
                        )
                    })}
                </div>

                <div className="p-4 border-t border-slate-100 bg-slate-50/50">
                    <Link
                        href="/dashboard/settings"
                        className={cn(
                            "group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200",
                            pathname.startsWith('/dashboard/settings')
                                ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/50"
                                : "text-slate-500 hover:bg-white hover:text-slate-900 hover:shadow-sm"
                        )}
                    >
                        <Settings className={cn(
                            "mr-3 flex-shrink-0 h-5 w-5 transition-colors",
                            pathname.startsWith('/dashboard/settings') ? "text-slate-700" : "text-slate-400 group-hover:text-slate-500"
                        )} />
                        系统设置
                    </Link>
                    <button
                        onClick={handleLogout}
                        className="w-full mt-1 group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all duration-200"
                    >
                        <LogOut className="mr-3 flex-shrink-0 h-5 w-5 text-slate-400 group-hover:text-red-500 transition-colors" />
                        退出账号
                    </button>
                </div>
            </aside>

            {/* Main Container */}
            <div className="flex-1 flex flex-col min-w-0 h-screen">
                {/* Top Navbar */}
                <header className="sticky top-0 z-30 flex h-16 flex-shrink-0 items-center justify-between gap-x-4 border-b border-slate-200/60 bg-white/70 backdrop-blur-xl px-4 sm:gap-x-6 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-4">
                        <button
                            type="button"
                            className="-m-2.5 p-2.5 text-slate-500 hover:text-slate-700 lg:hidden"
                            onClick={() => setSidebarOpen(true)}
                        >
                            <span className="sr-only">打开侧边栏</span>
                            <Menu className="h-6 w-6" aria-hidden="true" />
                        </button>
                        <div className="h-6 w-px bg-slate-200 lg:hidden" aria-hidden="true" />

                        {/* Search Box - Hidden on small screens */}
                        <div className="relative w-full max-w-sm hidden md:flex items-center">
                            <Search className="absolute left-3 h-4 w-4 text-slate-400" />
                            <input
                                className="h-10 w-full rounded-full border-0 bg-slate-100/80 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border focus:border-indigo-500"
                                placeholder="搜索项目、文档或功能 (Cmd+K)"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-x-4 lg:gap-x-6">
                        <button type="button" className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
                            <span className="sr-only">查看通知</span>
                            <Bell className="h-5 w-5" aria-hidden="true" />
                            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white"></span>
                        </button>

                        {/* Separator */}
                        <div className="hidden lg:block lg:h-6 lg:w-px lg:bg-slate-200" aria-hidden="true" />

                        {/* Profile dropdown */}
                        <div className="flex items-center gap-x-3 cursor-pointer p-1 pr-3 rounded-full hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-200">
                            <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-indigo-100 to-purple-100 flex items-center justify-center text-indigo-700 font-bold shadow-inner ring-1 ring-black/5">
                                {user?.nickname?.[0]?.toUpperCase() || 'U'}
                            </div>
                            <span className="hidden lg:flex lg:items-center">
                                <span className="text-sm font-semibold text-slate-700" aria-hidden="true">
                                    {user?.nickname || '未知用户'}
                                </span>
                            </span>
                        </div>
                    </div>
                </header>

                {/* Main Area */}
                <main className="flex-1 overflow-y-auto">
                    <div className="h-full w-full max-w-[1600px] mx-auto transition-all">
                        <div className="px-4 sm:px-6 lg:px-8 py-8 md:py-10 animate-in fade-in duration-700 slide-in-from-bottom-2">
                            {children}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    )
}
