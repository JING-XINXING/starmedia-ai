'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface Asset {
  id: string
  type: string
  name: string
  url: string
  size?: number
  mimeType?: string
  createdAt: string
}

export default function AssetsPage() {
  const router = useRouter()
  const { token, isAuthenticated } = useAuthStore()

  const [assets, setAssets] = useState<Asset[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filterType, setFilterType] = useState<string>('all')
  const [showUploadModal, setShowUploadModal] = useState(false)

  // 上传表单
  const [uploadName, setUploadName] = useState('')
  const [uploadType, setUploadType] = useState('IMAGE')
  const [uploadUrl, setUploadUrl] = useState('')

  useEffect(() => {
    if (!isAuthenticated || !token) {
      router.push('/')
      return
    }
    fetchAssets()
  }, [isAuthenticated, token, router, filterType])

  const fetchAssets = async () => {
    setIsLoading(true)
    try {
      const url = filterType === 'all'
        ? '/api/assets'
        : `/api/assets?type=${filterType}`
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.success) {
        setAssets(data.data.list || [])
      }
    } catch (error) {
      console.error('Failed to fetch assets:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadName || !uploadUrl) return

    try {
      const res = await fetch('/api/assets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: uploadName,
          type: uploadType,
          url: uploadUrl,
        }),
      })
      const data = await res.json()
      if (data.success) {
        fetchAssets()
        setShowUploadModal(false)
        setUploadName('')
        setUploadUrl('')
      } else {
        alert(data.message || '上传失败')
      }
    } catch (error) {
      console.error('Failed to upload:', error)
      alert('上传失败')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个素材吗？')) return

    try {
      const res = await fetch(`/api/assets?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.success) {
        setAssets(assets.filter(a => a.id !== id))
      }
    } catch (error) {
      console.error('Failed to delete:', error)
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'IMAGE': return '🖼️'
      case 'VIDEO': return '🎬'
      case 'AUDIO': return '🎵'
      case 'TEXT': return '📝'
      default: return '📁'
    }
  }

  const formatSize = (bytes?: number) => {
    if (!bytes) return '-'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-in-out">
      <div className="flex items-center justify-between mt-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">素材库</h1>
          <p className="mt-1 text-sm text-slate-500">集中管理您的所有图片、视频和音频素材。</p>
        </div>
        <Button onClick={() => setShowUploadModal(true)} className="shadow-sm">
          + 上传素材
        </Button>
      </div>

      <div className="">
        {/* 筛选标签 */}
        <Tabs value={filterType} onValueChange={setFilterType} className="mb-6">
          <TabsList>
            <TabsTrigger value="all">全部</TabsTrigger>
            <TabsTrigger value="IMAGE">图片</TabsTrigger>
            <TabsTrigger value="VIDEO">视频</TabsTrigger>
            <TabsTrigger value="AUDIO">音频</TabsTrigger>
            <TabsTrigger value="TEXT">文本</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* 素材列表 */}
        {isLoading ? (
          <div className="text-center py-12">加载中...</div>
        ) : assets.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <p className="text-slate-500 mb-4">暂无素材，点击上方按钮上传</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {assets.map((asset) => (
              <Card key={asset.id} className="overflow-hidden">
                <div className="aspect-square bg-slate-100 flex items-center justify-center">
                  {asset.type === 'IMAGE' ? (
                    <img src={asset.url} alt={asset.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-4xl">{getTypeIcon(asset.type)}</span>
                  )}
                </div>
                <CardContent className="p-3">
                  <p className="text-sm font-medium truncate">{asset.name}</p>
                  <div className="flex items-center justify-between mt-2">
                    <Badge variant="secondary">{asset.type}</Badge>
                    <button
                      onClick={() => handleDelete(asset.id)}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      删除
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* 上传弹窗 */}
        {showUploadModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md mx-4">
              <CardHeader>
                <CardTitle>上传素材</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpload} className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">素材名称</label>
                    <Input
                      placeholder="输入素材名称"
                      value={uploadName}
                      onChange={(e) => setUploadName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">素材类型</label>
                    <select
                      className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={uploadType}
                      onChange={(e) => setUploadType(e.target.value)}
                    >
                      <option value="IMAGE">图片</option>
                      <option value="VIDEO">视频</option>
                      <option value="AUDIO">音频</option>
                      <option value="TEXT">文本</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">文件URL</label>
                    <Input
                      placeholder="输入文件URL"
                      value={uploadUrl}
                      onChange={(e) => setUploadUrl(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={() => setShowUploadModal(false)} className="flex-1">
                      取消
                    </Button>
                    <Button type="submit" className="flex-1">
                      上传
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
