import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
  spring,
} from "remotion";

// HelloWorld 视频组件
// 时长: 5秒 (150帧 @ 30fps)
// 分辨率: 1920x1080

interface HelloWorldProps {
  title?: string;
  subtitle?: string;
  backgroundColor?: string;
}

export const HelloWorld: React.FC<HelloWorldProps> = ({
  title = "Hello World",
  subtitle = "StarMedia AI 视频生成",
  backgroundColor = "#1a1a2e",
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // 动画时长计算
  const fadeInDuration = fps * 0.5; // 0.5秒淡入
  const fadeOutStart = durationInFrames - fps * 0.5; // 最后0.5秒淡出

  // 标题动画 - 从下方滑入
  const titleY = spring({
    frame,
    fps,
    config: {
      damping: 15,
      stiffness: 100,
      mass: 0.8,
    },
    from: 100,
    to: 0,
    durationInFrames: fps * 1,
  });

  // 标题透明度动画
  const titleOpacity = interpolate(
    frame,
    [0, fadeInDuration, fadeOutStart, durationInFrames],
    [0, 1, 1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.ease,
    }
  );

  // 副标题动画 - 延迟出现
  const subtitleOpacity = interpolate(
    frame,
    [fps * 0.5, fps * 1, fadeOutStart, durationInFrames],
    [0, 1, 1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.ease,
    }
  );

  // 背景渐变动画
  const gradientProgress = interpolate(
    frame,
    [0, durationInFrames],
    [0, 360],
    {
      extrapolateLeft: "extend",
      extrapolateRight: "extend",
    }
  );

  // Logo/图标旋转动画
  const rotation = interpolate(
    frame,
    [0, durationInFrames],
    [0, 360],
    {
      extrapolateLeft: "extend",
      extrapolateRight: "extend",
    }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "system-ui, -apple-system, sans-serif",
        overflow: "hidden",
      }}
    >
      {/* 动态渐变背景 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(${gradientProgress}deg, 
            #667eea 0%, 
            #764ba2 25%, 
            #f093fb 50%, 
            #f5576c 75%, 
            #667eea 100%)`,
          opacity: 0.8,
        }}
      />

      {/* 装饰性圆形 */}
      <div
        style={{
          position: "absolute",
          width: 400,
          height: 400,
          borderRadius: "50%",
          background: "rgba(255, 255, 255, 0.1)",
          transform: `rotate(${rotation}deg) translateX(100px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 300,
          height: 300,
          borderRadius: "50%",
          background: "rgba(255, 255, 255, 0.05)",
          transform: `rotate(${-rotation * 0.5}deg) translateX(-150px)`,
        }}
      />

      {/* 主标题 */}
      <div
        style={{
          transform: `translateY(${titleY}px)`,
          opacity: titleOpacity,
          zIndex: 10,
        }}
      >
        <h1
          style={{
            fontSize: 120,
            fontWeight: "bold",
            color: "#ffffff",
            textShadow: "0 4px 30px rgba(0, 0, 0, 0.3)",
            margin: 0,
            letterSpacing: "-0.02em",
          }}
        >
          {title}
        </h1>
      </div>

      {/* 副标题 */}
      <div
        style={{
          opacity: subtitleOpacity,
          zIndex: 10,
          marginTop: 20,
        }}
      >
        <p
          style={{
            fontSize: 36,
            color: "rgba(255, 255, 255, 0.9)",
            textShadow: "0 2px 10px rgba(0, 0, 0, 0.2)",
            margin: 0,
            fontWeight: 300,
          }}
        >
          {subtitle}
        </p>
      </div>

      {/* 底部装饰线 */}
      <div
        style={{
          position: "absolute",
          bottom: 100,
          width: 200,
          height: 4,
          background: "rgba(255, 255, 255, 0.5)",
          borderRadius: 2,
          opacity: titleOpacity,
        }}
      />

      {/* 品牌标识 */}
      <div
        style={{
          position: "absolute",
          bottom: 40,
          opacity: subtitleOpacity,
          zIndex: 10,
        }}
      >
        <span
          style={{
            fontSize: 18,
            color: "rgba(255, 255, 255, 0.6)",
            letterSpacing: "0.1em",
          }}
        >
          🌟 StarMedia AI
        </span>
      </div>
    </AbsoluteFill>
  );
};

// 默认导出
export default HelloWorld;
