import { HelloWorld } from "./components/HelloWorld";
import { ProductIntro } from "./components/ProductIntro";
import { PromoVideo } from "./components/PromoVideo";
import { Tutorial } from "./components/Tutorial";

import React from "react";

// 视频模板类型定义
export type VideoTemplateId = "HelloWorld" | "ProductIntro" | "PromoVideo" | "Tutorial";

export interface VideoTemplateConfig {
  id: VideoTemplateId;
  name: string;
  description: string;
  category: "general" | "product" | "marketing" | "education";
  durationInFrames: number;
  fps: number;
  width: number;
  height: number;
  defaultProps: Record<string, unknown>;
}

// 视频模板配置列表
export const videoTemplates: VideoTemplateConfig[] = [
  {
    id: "HelloWorld",
    name: "Hello World",
    description: "基础演示模板，适合快速测试",
    category: "general",
    durationInFrames: 150, // 5秒 @ 30fps
    fps: 30,
    width: 1920,
    height: 1080,
    defaultProps: {
      title: "Hello World",
      subtitle: "StarMedia AI 视频生成",
      backgroundColor: "#1a1a2e",
    },
  },
  {
    id: "ProductIntro",
    name: "产品介绍",
    description: "产品发布、功能介绍、品牌展示模板",
    category: "product",
    durationInFrames: 240, // 8秒 @ 30fps
    fps: 30,
    width: 1920,
    height: 1080,
    defaultProps: {
      productName: "智能产品",
      tagline: "让生活更美好",
      features: [
        { icon: "⚡", title: "高效", description: "快速响应" },
        { icon: "🔒", title: "安全", description: "数据加密" },
        { icon: "🎯", title: "精准", description: "智能匹配" },
      ],
      primaryColor: "#6366f1",
      secondaryColor: "#8b5cf6",
    },
  },
  {
    id: "PromoVideo",
    name: "营销推广",
    description: "促销活动、限时优惠、品牌营销模板",
    category: "marketing",
    durationInFrames: 180, // 6秒 @ 30fps
    fps: 30,
    width: 1920,
    height: 1080,
    defaultProps: {
      headline: "限时特惠",
      subheadline: "全场商品低至5折起",
      offerText: "SAVE 50%",
      ctaText: "立即抢购",
      urgencyText: "仅限今日",
      accentColor: "#f43f5e",
      backgroundColor: "#0f0f0f",
    },
  },
  {
    id: "Tutorial",
    name: "教程演示",
    description: "教程讲解、操作演示、知识科普模板",
    category: "education",
    durationInFrames: 300, // 10秒 @ 30fps
    fps: 30,
    width: 1920,
    height: 1080,
    defaultProps: {
      title: "快速入门教程",
      steps: [
        { number: 1, title: "第一步", description: "了解基础知识" },
        { number: 2, title: "第二步", description: "掌握核心技能" },
        { number: 3, title: "第三步", description: "实践应用" },
      ],
      themeColor: "#22c55e",
      backgroundColor: "#0c0c0c",
    },
  },
];

// Remotion Composition 配置类型
interface CompositionConfig {
  id: string;
  component: React.ComponentType<Record<string, unknown>>;
  durationInFrames: number;
  fps: number;
  width: number;
  height: number;
  defaultProps: Record<string, unknown>;
}

// Remotion Composition 配置
export const compositions: CompositionConfig[] = videoTemplates.map((template) => ({
  id: template.id,
  component: getTemplateComponent(template.id),
  durationInFrames: template.durationInFrames,
  fps: template.fps,
  width: template.width,
  height: template.height,
  defaultProps: template.defaultProps,
}));

// 根据模板ID获取组件
function getTemplateComponent(id: VideoTemplateId) {
  switch (id) {
    case "HelloWorld":
      return HelloWorld;
    case "ProductIntro":
      return ProductIntro;
    case "PromoVideo":
      return PromoVideo;
    case "Tutorial":
      return Tutorial;
    default:
      return HelloWorld;
  }
}

// 获取模板配置
export function getTemplateConfig(id: VideoTemplateId): VideoTemplateConfig | undefined {
  return videoTemplates.find((t) => t.id === id);
}

// 导出所有组件
export { HelloWorld, ProductIntro, PromoVideo, Tutorial };