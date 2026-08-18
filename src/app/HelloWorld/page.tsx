"use client";

import React, { useState, useCallback } from "react";
import { Player } from "@remotion/player";
import { HelloWorld } from "../../../remotion/components/HelloWorld";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

// 视频配置
const VIDEO_CONFIG = {
  durationInFrames: 150,
  fps: 30,
  width: 1920,
  height: 1080,
};

export default function HelloWorldPage() {
  const [title, setTitle] = useState("Hello World");
  const [subtitle, setSubtitle] = useState("StarMedia AI 视频生成");
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState("");

  // 导出视频
  const handleExport = useCallback(async () => {
    setIsExporting(true);
    setExportProgress("正在准备导出...");

    try {
      const response = await fetch("/api/video/export", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          compositionId: "HelloWorld",
          props: {
            title,
            subtitle,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("导出失败");
      }

      const data = await response.json();
      
      if (data.success && data.data?.videoUrl) {
        // 下载视频
        const link = document.createElement("a");
        link.href = data.data.videoUrl;
        link.download = `HelloWorld_${Date.now()}.mp4`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        setExportProgress("导出成功！");
      } else {
        throw new Error(data.message || "导出失败");
      }
    } catch (error) {
      console.error("Export error:", error);
      setExportProgress(`导出失败: ${error instanceof Error ? error.message : "未知错误"}`);
    } finally {
      setIsExporting(false);
    }
  }, [title, subtitle]);

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* 页面标题 */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">
            🎬 Remotion 视频演示
          </h1>
          <p className="text-slate-500">
            StarMedia AI 使用 Remotion 生成程序化视频
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 视频预览区域 */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>视频预览</CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className="rounded-lg overflow-hidden bg-slate-900"
                  style={{
                    aspectRatio: "16/9",
                  }}
                >
                  <Player
                    component={HelloWorld}
                    durationInFrames={VIDEO_CONFIG.durationInFrames}
                    fps={VIDEO_CONFIG.fps}
                    compositionWidth={VIDEO_CONFIG.width}
                    compositionHeight={VIDEO_CONFIG.height}
                    style={{
                      width: "100%",
                      height: "100%",
                    }}
                    controls
                    autoPlay
                    loop
                    inputProps={{
                      title,
                      subtitle,
                    }}
                  />
                </div>

                {/* 播放控制提示 */}
                <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
                  <span>⏱️ 时长: 5秒</span>
                  <span>🎥 分辨率: 1920×1080 (Full HD)</span>
                  <span>🎞️ 帧率: 30fps</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 参数设置区域 */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>视频参数</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    主标题
                  </label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="输入主标题..."
                    maxLength={50}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">
                    副标题
                  </label>
                  <Input
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="输入副标题..."
                    maxLength={100}
                  />
                </div>

                <Button
                  className="w-full"
                  onClick={handleExport}
                  disabled={isExporting}
                >
                  {isExporting ? "导出中..." : "⬇️ 导出视频"}
                </Button>

                {exportProgress && (
                  <p className="text-sm text-center text-slate-500">
                    {exportProgress}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* 技术说明 */}
            <Card>
              <CardHeader>
                <CardTitle>技术栈</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-slate-600">
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    Remotion - React 视频编程
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                    React 19 + TypeScript
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    FFmpeg 视频渲染
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
