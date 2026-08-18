import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
  spring,
  Sequence,
} from "remotion";

// 产品介绍视频模板
// 时长: 8秒 (240帧 @ 30fps)
// 分辨率: 1920x1080
// 适用场景: 产品发布、功能介绍、品牌展示

interface ProductFeature {
  icon: string;
  title: string;
  description: string;
}

interface ProductIntroProps {
  productName?: string;
  tagline?: string;
  features?: ProductFeature[];
  primaryColor?: string;
  secondaryColor?: string;
}

export const ProductIntro: React.FC<ProductIntroProps> = ({
  productName = "智能产品",
  tagline = "让生活更美好",
  features = [
    { icon: "⚡", title: "高效", description: "快速响应" },
    { icon: "🔒", title: "安全", description: "数据加密" },
    { icon: "🎯", title: "精准", description: "智能匹配" },
  ],
  primaryColor = "#6366f1",
  secondaryColor = "#8b5cf6",
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // 动画时长计算
  const fadeInDuration = fps * 0.8;
  const fadeOutStart = durationInFrames - fps * 0.5;

  // Logo/Product名称动画
  const logoScale = spring({
    frame,
    fps,
    config: {
      damping: 12,
      stiffness: 80,
      mass: 1,
    },
    from: 0.5,
    to: 1,
    durationInFrames: fps * 1.2,
  });

  // Logo旋转效果
  const logoRotation = interpolate(
    frame,
    [0, fps * 2],
    [180, 0],
    { extrapolateRight: "clamp" }
  );

  // 标语淡入
  const taglineOpacity = interpolate(
    frame,
    [fps * 1, fps * 1.8, fadeOutStart, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // 特性卡片动画 - 依次出现
  const featureAnimations = features.map((_, index) => {
    const delay = fps * (2 + index * 0.5);
    const opacity = interpolate(
      frame,
      [delay, delay + fps * 0.5, fadeOutStart, durationInFrames],
      [0, 1, 1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    const translateY = spring({
      frame: frame - delay,
      fps,
      config: { damping: 15, stiffness: 100 },
      from: 50,
      to: 0,
      durationInFrames: fps * 0.5,
    });
    return { opacity, translateY };
  });

  // 背景渐变动画
  const gradientAngle = interpolate(frame, [0, durationInFrames], [0, 180]);

  // 粒子效果
  const particles = Array.from({ length: 20 }, (_, i) => ({
    x: (i * 97) % 1920,
    y: interpolate(
      frame,
      [0, durationInFrames],
      [1080 + i * 50, -100 - i * 30],
      { extrapolateLeft: "extend", extrapolateRight: "extend" }
    ),
    size: 4 + (i % 4) * 2,
    opacity: 0.1 + (i % 5) * 0.05,
  }));

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(${gradientAngle}deg, ${primaryColor}, ${secondaryColor})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "system-ui, -apple-system, sans-serif",
        overflow: "hidden",
      }}
    >
      {/* 背景粒子 */}
      {particles.map((particle, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: particle.x,
            top: particle.y,
            width: particle.size,
            height: particle.size,
            borderRadius: "50%",
            backgroundColor: "rgba(255, 255, 255, 0.3)",
            opacity: particle.opacity,
          }}
        />
      ))}

      {/* 装饰圆环 */}
      <div
        style={{
          position: "absolute",
          width: 600,
          height: 600,
          borderRadius: "50%",
          border: "2px solid rgba(255, 255, 255, 0.1)",
          transform: `rotate(${interpolate(frame, [0, fps * 5], [0, 360])}deg)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 500,
          height: 500,
          borderRadius: "50%",
          border: "1px solid rgba(255, 255, 255, 0.05)",
          transform: `rotate(${interpolate(frame, [0, fps * 5], [360, 0])}deg)`,
        }}
      />

      {/* 产品名称区域 */}
      <div
        style={{
          transform: `scale(${logoScale}) rotate(${logoRotation}deg)`,
          opacity: logoScale,
          marginBottom: 30,
        }}
      >
        <div
          style={{
            width: 150,
            height: 150,
            borderRadius: 30,
            background: "rgba(255, 255, 255, 0.15)",
            backdropFilter: "blur(10px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.2)",
          }}
        >
          <span style={{ fontSize: 80 }}>🚀</span>
        </div>
      </div>

      {/* 产品名称 */}
      <h1
        style={{
          fontSize: 100,
          fontWeight: "bold",
          color: "#ffffff",
          textShadow: "0 4px 30px rgba(0, 0, 0, 0.3)",
          margin: 0,
          letterSpacing: "-0.02em",
          transform: `scale(${logoScale})`,
          opacity: logoScale,
        }}
      >
        {productName}
      </h1>

      {/* 标语 */}
      <p
        style={{
          fontSize: 40,
          color: "rgba(255, 255, 255, 0.9)",
          marginTop: 20,
          marginBottom: 60,
          fontWeight: 300,
          opacity: taglineOpacity,
        }}
      >
        {tagline}
      </p>

      {/* 特性卡片 */}
      <div
        style={{
          display: "flex",
          gap: 30,
          marginTop: 40,
        }}
      >
        {features.map((feature, index) => (
          <div
            key={index}
            style={{
              width: 280,
              padding: "30px 25px",
              borderRadius: 20,
              background: "rgba(255, 255, 255, 0.1)",
              backdropFilter: "blur(10px)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              opacity: featureAnimations[index].opacity,
              transform: `translateY(${featureAnimations[index].translateY}px)`,
            }}
          >
            <span style={{ fontSize: 50, marginBottom: 15 }}>{feature.icon}</span>
            <h3
              style={{
                fontSize: 28,
                color: "#ffffff",
                margin: "0 0 10px 0",
                fontWeight: 600,
              }}
            >
              {feature.title}
            </h3>
            <p
              style={{
                fontSize: 18,
                color: "rgba(255, 255, 255, 0.8)",
                margin: 0,
                textAlign: "center",
              }}
            >
              {feature.description}
            </p>
          </div>
        ))}
      </div>

      {/* 底部品牌 */}
      <div
        style={{
          position: "absolute",
          bottom: 40,
          opacity: taglineOpacity,
        }}
      >
        <span
          style={{
            fontSize: 16,
            color: "rgba(255, 255, 255, 0.6)",
            letterSpacing: "0.1em",
          }}
        >
          🌟 StarMedia AI · 产品介绍
        </span>
      </div>
    </AbsoluteFill>
  );
};

export default ProductIntro;