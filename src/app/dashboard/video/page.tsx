"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import { useApiKeyStore } from "@/stores/apiKeyStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Project {
  id: string;
  title: string;
  type: string;
  content?: string;
}

// 预设音色
const VOICES = [
  { id: "rachel", name: "Rachel", gender: "female", description: "清澈女声" },
  { id: "domi", name: "Domi", gender: "female", description: "温柔女声" },
  { id: "bella", name: "Bella", gender: "female", description: "活泼女声" },
  { id: "arnold", name: "Arnold", gender: "male", description: "成熟男声" },
  { id: "adam", name: "Adam", gender: "male", description: "自然男声" },
  { id: "sam", name: "Sam", gender: "male", description: "年轻男声" },
];

// 视频模板 - 与 Remotion compositions 同步
const VIDEO_TEMPLATES = [
  { id: "HelloWorld", name: "Hello World", description: "基础演示模板，适合快速测试", category: "general", duration: 5 },
  { id: "ProductIntro", name: "产品介绍", description: "产品发布、功能介绍、品牌展示", category: "product", duration: 8 },
  { id: "PromoVideo", name: "营销推广", description: "促销活动、限时优惠、品牌营销", category: "marketing", duration: 6 },
  { id: "Tutorial", name: "教程演示", description: "教程讲解、操作演示、知识科普", category: "education", duration: 10 },
];

// AI视频风格
const VIDEO_STYLES = [
  { id: "cinematic", name: "电影感", description: " cinematic 风格，适合故事讲述" },
  { id: "vlog", name: "Vlog", description: "轻松自然的Vlog风格" },
  { id: "corporate", name: "商务", description: "专业商务风格" },
  { id: "creative", name: "创意", description: "艺术创意风格" },
];

export default function VideoPage() {
  const router = useRouter();
  const { token, isAuthenticated } = useAuthStore();
  const { apiKeys, setApiKeys } = useApiKeyStore();

  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // TTS 状态
  const [isGeneratingTTS, setIsGeneratingTTS] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [inputText, setInputText] = useState("");
  const [selectedVoice, setSelectedVoice] = useState("rachel");
  const [generatedAudio, setGeneratedAudio] = useState<string | null>(null);
  const [generationProgress, setGenerationProgress] = useState("");

  // AI视频生成状态
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoPrompt, setVideoPrompt] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("HelloWorld");
  const [selectedStyle, setSelectedStyle] = useState("cinematic");
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [generatedVideo, setGeneratedVideo] = useState<string | null>(null);
  const [videoProgress, setVideoProgress] = useState("");

  useEffect(() => {
    if (!isAuthenticated || !token) {
      router.push("/");
      return;
    }
    fetchData();
  }, [isAuthenticated, token, router]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [projectsRes, keysRes] = await Promise.all([
        fetch("/api/projects", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("/api/keys", { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      const projectsData = await projectsRes.json();
      const keysData = await keysRes.json();

      if (projectsData.success) {
        setProjects(projectsData.data || []);
      }
      if (keysData.success) {
        setApiKeys(keysData.data || []);
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleProjectSelect = (project: Project) => {
    setSelectedProject(project);
    if (project.content) {
      setInputText(project.content);
      setVideoPrompt(project.content);
    }
  };

  // TTS 生成
  const handleGenerateTTS = async () => {
    if (!inputText.trim()) {
      alert("请输入要转换的文字");
      return;
    }

    const hasElevenLabsKey = apiKeys.some((k) => k.provider === "elevenlabs");
    if (!hasElevenLabsKey) {
      alert("请先在设置中添加 ElevenLabs API Key");
      router.push("/dashboard/settings");
      return;
    }

    setIsGeneratingTTS(true);
    setGeneratedAudio(null);
    setGenerationProgress("正在生成语音...");

    try {
      const res = await fetch("/api/video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          type: "tts",
          projectId: selectedProject?.id,
          params: {
            text: inputText,
            voiceId: selectedVoice,
          },
        }),
      });

      const data = await res.json();
      if (data.success) {
        setGeneratedAudio(data.data.audioBase64);
        setGenerationProgress(`生成完成！时长约 ${data.data.duration} 秒`);
      } else {
        alert(data.message || "生成失败");
        setGenerationProgress("");
      }
    } catch (error) {
      console.error("Failed to generate:", error);
      alert("生成失败");
      setGenerationProgress("");
    } finally {
      setIsGeneratingTTS(false);
    }
  };

  // 根据模板ID生成对应的props
  const getTemplateProps = (templateId: string, title: string, subtitle: string) => {
    switch (templateId) {
      case "ProductIntro":
        return {
          productName: title,
          tagline: subtitle,
          features: [
            { icon: "⚡", title: "高效", description: "快速响应" },
            { icon: "🔒", title: "安全", description: "数据加密" },
            { icon: "🎯", title: "精准", description: "智能匹配" },
          ],
          primaryColor: "#6366f1",
          secondaryColor: "#8b5cf6",
        };
      case "PromoVideo":
        return {
          headline: title,
          subheadline: subtitle,
          offerText: "限时优惠",
          ctaText: "立即抢购",
          urgencyText: "仅限今日",
          accentColor: "#f43f5e",
          backgroundColor: "#0f0f0f",
        };
      case "Tutorial":
        return {
          title: title,
          steps: [
            { number: 1, title: "第一步", description: "了解基础知识" },
            { number: 2, title: "第二步", description: "掌握核心技能" },
            { number: 3, title: "第三步", description: "实践应用" },
          ],
          themeColor: "#22c55e",
          backgroundColor: "#0c0c0c",
        };
      default:
        return {
          title,
          subtitle,
          backgroundColor: "#1a1a2e",
        };
    }
  };

  // AI视频生成
  const handleGenerateVideo = async () => {
    if (!videoPrompt.trim()) {
      alert("请输入视频描述");
      return;
    }

    setIsGeneratingVideo(true);
    setGeneratedVideo(null);
    setVideoProgress("正在生成视频脚本...");

    try {
      // 第一步：使用LLM生成视频脚本
      const scriptRes = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          type: "script",
          params: {
            topic: videoPrompt,
            duration: "short",
            style: selectedStyle,
          },
        }),
      });

      const scriptData = await scriptRes.json();
      
      if (!scriptData.success) {
        throw new Error(scriptData.message || "脚本生成失败");
      }

      setVideoProgress("正在渲染视频...");

      // 从生成的内容中提取标题（取前15个字符）
      const generatedContent = scriptData.data?.content || "";
      const title = generatedContent.slice(0, 15) || "AI生成视频";
      const subtitle = "StarMedia AI 智能创作";

      // 第二步：调用视频生成API
      const videoRes = await fetch("/api/video/export", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          compositionId: selectedTemplate,
          props: getTemplateProps(selectedTemplate, title, subtitle),
        }),
      });

      const videoData = await videoRes.json();

      if (videoData.success) {
        setGeneratedVideo(videoData.data.videoUrl);
        setVideoProgress("视频生成完成！");
      } else {
        throw new Error(videoData.message || "视频生成失败");
      }
    } catch (error) {
      console.error("Video generation error:", error);
      alert(error instanceof Error ? error.message : "视频生成失败");
      setVideoProgress("");
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  // 图片上传处理
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const downloadAudio = () => {
    if (!generatedAudio) return;
    const link = document.createElement("a");
    link.href = generatedAudio;
    link.download = `tts_${Date.now()}.mp3`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadVideo = () => {
    if (!generatedVideo) return;
    const link = document.createElement("a");
    link.href = generatedVideo;
    link.download = `video_${Date.now()}.mp4`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-in-out max-w-5xl mx-auto">
      <div className="flex items-center justify-between mt-2 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            视频生成工作流
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            AI 配音 + 智能视频合成，一键生成专业视频内容
          </p>
        </div>
      </div>

      {/* API Key 检查 */}
      {!apiKeys.some((k) => k.provider === "elevenlabs") && (
        <Card className="mb-6">
          <CardContent className="py-6 text-center">
            <p className="text-slate-500 mb-4">
              请先配置 ElevenLabs API Key 才能使用 AI 配音功能
            </p>
            <Button onClick={() => router.push("/dashboard/settings")}>
              前往设置
            </Button>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="ai-video" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="ai-video">🎬 AI 视频生成</TabsTrigger>
          <TabsTrigger value="tts">🎤 AI 配音</TabsTrigger>
        </TabsList>

        {/* AI 视频生成标签页 */}
        <TabsContent value="ai-video" className="mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 输入区域 */}
            <Card>
              <CardHeader>
                <CardTitle>AI 视频生成</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* 选择项目 */}
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    关联项目（可选）
                  </label>
                  <select
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                    value={selectedProject?.id || ""}
                    onChange={(e) => {
                      const project = projects.find((p) => p.id === e.target.value);
                      if (project) handleProjectSelect(project);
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

                {/* 视频描述 */}
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    视频描述
                  </label>
                  <Textarea
                    placeholder="描述你想要生成的视频内容，例如：一个关于科技产品介绍的视频，开场有公司名称和Logo..."
                    value={videoPrompt}
                    onChange={(e) => setVideoPrompt(e.target.value)}
                    rows={4}
                  />
                </div>

                {/* 选择模板 */}
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    视频模板
                  </label>
                  <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VIDEO_TEMPLATES.map((template) => (
                        <SelectItem key={template.id} value={template.id}>
                          <div className="flex items-center gap-2">
                            <span>{template.name}</span>
                            <span className="text-xs text-slate-500">({template.duration}s)</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {/* 模板详情 */}
                  {selectedTemplate && (
                    <div className="mt-2 p-3 bg-slate-50 rounded-lg text-sm">
                      <p className="font-medium">
                        {VIDEO_TEMPLATES.find((t) => t.id === selectedTemplate)?.description}
                      </p>
                      <p className="text-slate-500 mt-1">
                        类别: {VIDEO_TEMPLATES.find((t) => t.id === selectedTemplate)?.category} |
                        时长: {VIDEO_TEMPLATES.find((t) => t.id === selectedTemplate)?.duration}秒
                      </p>
                    </div>
                  )}
                </div>

                {/* 选择风格 */}
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    视频风格
                  </label>
                  <Select value={selectedStyle} onValueChange={setSelectedStyle}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VIDEO_STYLES.map((style) => (
                        <SelectItem key={style.id} value={style.id}>
                          {style.name} - {style.description}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* 图片上传 */}
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    参考图片（可选）
                  </label>
                  <div className="flex items-center gap-4">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="flex-1"
                    />
                    {uploadedImage && (
                      <Badge variant="secondary">已上传</Badge>
                    )}
                  </div>
                  {uploadedImage && (
                    <img
                      src={uploadedImage}
                      alt="Uploaded"
                      className="mt-2 max-h-32 rounded-lg object-cover"
                    />
                  )}
                </div>

                <Button
                  className="w-full"
                  onClick={handleGenerateVideo}
                  disabled={isGeneratingVideo || !videoPrompt.trim()}
                >
                  {isGeneratingVideo ? "生成中..." : "🎬 生成 AI 视频"}
                </Button>
              </CardContent>
            </Card>

            {/* 预览区域 */}
            <Card>
              <CardHeader>
                <CardTitle>视频预览</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {videoProgress && (
                  <div className="text-center py-4">
                    <p className="text-slate-500">{videoProgress}</p>
                  </div>
                )}

                {generatedVideo ? (
                  <div className="space-y-4">
                    <div className="bg-slate-100 rounded-lg p-4">
                      <video
                        controls
                        className="w-full rounded-lg"
                        src={generatedVideo}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={downloadVideo} className="flex-1">
                        ⬇️ 下载视频
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setGeneratedVideo(null);
                          setVideoProgress("");
                        }}
                        className="flex-1"
                      >
                        🔄 重新生成
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400">
                    <p className="text-4xl mb-4">🎬</p>
                    <p>生成的视频将显示在这里</p>
                    <p className="text-sm mt-2">
                      支持导出 MP4 格式，分辨率 1920×1080
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* AI 配音标签页 */}
        <TabsContent value="tts" className="mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 输入区域 */}
            <Card>
              <CardHeader>
                <CardTitle>AI 配音</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* 选择项目 */}
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    关联项目（可选）
                  </label>
                  <select
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                    value={selectedProject?.id || ""}
                    onChange={(e) => {
                      const project = projects.find((p) => p.id === e.target.value);
                      if (project) handleProjectSelect(project);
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
                  <label className="text-sm font-medium mb-2 block">
                    选择音色
                  </label>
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
                  <label className="text-sm font-medium mb-2 block">
                    输入要转换的文字
                  </label>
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
                  onClick={handleGenerateTTS}
                  disabled={isGeneratingTTS || !inputText.trim() || !apiKeys.some((k) => k.provider === "elevenlabs")}
                >
                  {isGeneratingTTS ? "生成中..." : "🎤 开始生成语音"}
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
                      <audio controls className="w-full" src={generatedAudio} />
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={downloadAudio} className="flex-1">
                        ⬇️ 下载音频
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setGeneratedAudio(null);
                          setGenerationProgress("");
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
                        className={`p-2 rounded border text-center cursor-pointer ${
                          selectedVoice === voice.id
                            ? "border-blue-500 bg-blue-50"
                            : "border-slate-200"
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
        </TabsContent>
      </Tabs>
    </div>
  );
}
