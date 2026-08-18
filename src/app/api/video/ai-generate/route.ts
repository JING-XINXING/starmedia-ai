import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { successResponse, unauthorizedResponse, errorResponse } from "@/lib/response";

// POST /api/video/ai-generate - AI多模态视频生成
export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) {
      return unauthorizedResponse();
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return unauthorizedResponse();
    }

    const { 
      prompt, 
      imageUrl, 
      template = "hello", 
      style = "cinematic",
      duration = 5,
      projectId 
    } = await request.json();

    if (!prompt) {
      return errorResponse("Prompt is required", 400);
    }

    // 获取用户的 LLM API Key (MiniMax 或其他)
    const apiKeyRecord = await prisma.apiKey.findFirst({
      where: {
        userId: decoded.userId,
        provider: "minimax",
        isActive: true,
      },
    });

    if (!apiKeyRecord) {
      return errorResponse("请先配置 MiniMax API Key", 400);
    }

    // 构建多模态提示词
    const multimodalPrompt = buildMultimodalPrompt(prompt, template, style, imageUrl);

    // 调用 MiniMax API 生成视频内容脚本
    const scriptResult = await generateVideoScript(
      apiKeyRecord.keyValue,
      multimodalPrompt,
      imageUrl
    );

    if (!scriptResult.success) {
      return errorResponse(scriptResult.error || "脚本生成失败");
    }

    // 创建任务记录
    const task = await prisma.task.create({
      data: {
        userId: decoded.userId,
        projectId: projectId || null,
        type: "RENDER",
        status: "PROCESSING",
        progress: 30,
        input: JSON.stringify({
          prompt,
          template,
          style,
          hasImage: !!imageUrl,
        }),
      },
    });

    // 返回生成的脚本和任务ID
    return successResponse({
      taskId: task.id,
      script: scriptResult.data,
      message: "视频脚本生成成功，开始渲染...",
    });

  } catch (err) {
    console.error("AI video generation error:", err);
    return errorResponse("AI video generation failed");
  }
}

// 构建多模态提示词
function buildMultimodalPrompt(
  userPrompt: string, 
  template: string, 
  style: string,
  imageUrl?: string
): string {
  const templateDescriptions: Record<string, string> = {
    hello: "问候视频模板，适合个人或品牌的开场问候",
    intro: "产品介绍模板，适合展示产品特点和优势",
    promo: "营销推广模板，适合促销活动和广告宣传",
    tutorial: "教程演示模板，适合步骤讲解和操作指南",
  };

  const styleDescriptions: Record<string, string> = {
    cinematic: "电影感风格，使用深色调和戏剧性光影",
    vlog: "Vlog风格，轻松自然，适合日常生活记录",
    corporate: "商务风格，专业简洁，适合企业宣传",
    creative: "创意风格，艺术感强，色彩丰富",
  };

  let prompt = `请根据以下信息生成一个视频脚本：

用户需求: ${userPrompt}
视频模板: ${templateDescriptions[template] || template}
视觉风格: ${styleDescriptions[style] || style}
`;

  if (imageUrl) {
    prompt += `\n参考图片: 用户已上传参考图片，请结合图片内容生成视频脚本。`;
  }

  prompt += `

请生成以下格式的JSON响应：
{
  "title": "视频主标题（15字以内）",
  "subtitle": "视频副标题（30字以内）",
  "scenes": [
    {
      "timestamp": "0:00-0:05",
      "description": "场景描述",
      "visual": "视觉元素描述",
      "text": "屏幕上显示的文字"
    }
  ],
  "suggestedMusic": "建议的背景音乐风格",
  "colorPalette": ["#颜色1", "#颜色2", "#颜色3"]
}

请确保内容符合中国自媒体平台规范，积极向上。`;

  return prompt;
}

// 调用 MiniMax API 生成视频脚本
async function generateVideoScript(apiKey: string, prompt: string, imageUrl?: string) {
  try {
    const response = await fetch("https://api.minimax.chat/v1/text/chatcompletion_v2", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "MiniMax-M2.5",
        messages: [
          {
            role: "system",
            content: "你是一个专业的视频脚本生成助手，擅长根据用户需求生成适合短视频平台的视频脚本。",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `API request failed: ${response.status}`);
    }

    const data = await response.json();
    
    // 解析返回的内容
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("No content generated");
    }

    // 尝试解析JSON
    try {
      const scriptData = JSON.parse(content);
      return {
        success: true,
        data: scriptData,
      };
    } catch {
      // 如果不是JSON格式，包装成对象返回
      return {
        success: true,
        data: {
          title: content.slice(0, 15),
          subtitle: content.slice(0, 30),
          rawContent: content,
        },
      };
    }
  } catch (error) {
    console.error("Script generation error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Script generation failed",
    };
  }
}

// GET /api/video/ai-generate/status?taskId=xxx - 查询生成状态
export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) {
      return unauthorizedResponse();
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return unauthorizedResponse();
    }

    const { searchParams } = new URL(request.url);
    const taskId = searchParams.get("taskId");

    if (!taskId) {
      return errorResponse("Task ID is required", 400);
    }

    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        userId: decoded.userId,
      },
    });

    if (!task) {
      return errorResponse("Task not found", 404);
    }

    return successResponse({
      taskId: task.id,
      status: task.status,
      progress: task.progress,
      result: task.result ? JSON.parse(task.result) : null,
      error: task.error,
      createdAt: task.createdAt,
      completedAt: task.completedAt,
    });
  } catch (err) {
    console.error("Get task status error:", err);
    return errorResponse("Failed to get task status");
  }
}
