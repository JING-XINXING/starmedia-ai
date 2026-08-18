import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
  spring,
} from "remotion";

// 营销推广视频模板
// 时长: 6秒 (180帧 @ 30fps)
// 分辨率: 1920x1080
// 适用场景: 促销活动、限时优惠、品牌营销

interface PromoVideoProps {
  headline?: string;
  subheadline?: string;
  offerText?: string;
  ctaText?: string;
  urgencyText?: string;
  accentColor?: string;
  backgroundColor?: string;
}

export const PromoVideo: React.FC<PromoVideoProps> = ({
  headline = "限时特惠",
  subheadline = "全场商品低至5折起",
  offerText = "SAVE 50%",
  ctaText = "立即抢购",
  urgencyText = "仅限今日",
  accentColor = "#f43f5e",
  backgroundColor = "#0f0f0f",
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // 闪烁效果
  const flashOpacity = interpolate(
    frame % (fps * 0.5),
    [0, fps * 0.25, fps * 0.5],
    [0, 0.3, 0],
    { extrapolateRight: "clamp" }
  );

  // 标题缩放动画
  const headlineScale = spring({
    frame,
    fps,
    config: {
      damping: 10,
      stiffness: 100,
      mass: 0.8,
    },
    from: 0.3,
    to: 1,
    durationInFrames: fps * 0.8,
  });

  // 副标题滑入
  const subheadlineX = spring({
    frame: frame - fps * 0.3,
    fps,
    config: {
      damping: 15,
      stiffness: 80,
    },
    from: -200,
    to: 0,
    durationInFrames: fps * 0.6,
  });

  // 优惠文字脉冲效果
  const offerPulse = 1 + Math.sin(frame * 0.15) * 0.05;
  const offerGlow = interpolate(
    frame % fps,
    [0, fps * 0.5, fps],
    [0, 20, 0],
    { extrapolateRight: "clamp" }
  );

  // CTA按钮动画
  const ctaScale = spring({
    frame: frame - fps * 1,
    fps,
    config: {
      damping: 12,
      stiffness: 150,
    },
    from: 0,
    to: 1,
    durationInFrames: fps * 0.5,
  });

  // 倒计时/紧迫感动画
  const urgencyShake = Math.sin(frame * 0.5) * 3;
  const urgencyOpacity = interpolate(
    frame,
    [fps * 1.5, fps * 2, durationInFrames - fps * 0.5, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // 背景移动
  const bgOffset = interpolate(frame, [0, durationInFrames], [0, 100]);

  // 装饰线条
  const lineProgress = interpolate(
    frame,
    [fps * 0.5, fps * 2],
    [0, 100],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // 霓虹灯效果
  const neonFlicker = frame % 10 < 8 ? 1 : 0.8;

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
      {/* 动态背景网格 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
          `,
          backgroundSize: "50px 50px",
          transform: `translate(${bgOffset}px, ${bgOffset}px)`,
        }}
      />

      {/* 闪烁效果层 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at center, ${accentColor}40, transparent 70%)`,
          opacity: flashOpacity,
        }}
      />

      {/* 顶部装饰线 */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: `${lineProgress}%`,
          height: 4,
          background: `linear-gradient(90deg, transparent, ${accentColor})`,
        }}
      />

      {/* 主标题 */}
      <div
        style={{
          transform: `scale(${headlineScale})`,
          marginBottom: 20,
        }}
      >
        <h1
          style={{
            fontSize: 140,
            fontWeight: 900,
            color: "#ffffff",
            textShadow: `
              0 0 10px ${accentColor},
              0 0 20px ${accentColor},
              0 0 40px ${accentColor}
            `,
            margin: 0,
            letterSpacing: "0.05em",
            textTransform: "uppercase",
          }}
        >
          {headline}
        </h1>
      </div>

      {/* 副标题 */}
      <div
        style={{
          transform: `translateX(${subheadlineX}px)`,
          marginBottom: 40,
        }}
      >
        <p
          style={{
            fontSize: 36,
            color: "rgba(255, 255, 255, 0.8)",
            margin: 0,
            fontWeight: 400,
          }}
        >
          {subheadline}
        </p>
      </div>

      {/* 优惠标签 */}
      <div
        style={{
          transform: `scale(${offerPulse})`,
          marginBottom: 50,
          padding: "20px 60px",
          borderRadius: 15,
          background: `linear-gradient(135deg, ${accentColor}, ${accentColor}dd)`,
          boxShadow: `0 0 ${offerGlow}px ${accentColor}`,
        }}
      >
        <span
          style={{
            fontSize: 60,
            fontWeight: 900,
            color: "#ffffff",
            letterSpacing: "0.1em",
          }}
        >
          {offerText}
        </span>
      </div>

      {/* CTA按钮 */}
      <div
        style={{
          transform: `scale(${ctaScale})`,
          padding: "25px 80px",
          borderRadius: 50,
          background: "#ffffff",
          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
          cursor: "pointer",
        }}
      >
        <span
          style={{
            fontSize: 32,
            fontWeight: 700,
            color: backgroundColor,
            letterSpacing: "0.05em",
          }}
        >
          {ctaText} →
        </span>
      </div>

      {/* 紧迫感文字 */}
      <div
        style={{
          position: "absolute",
          bottom: 80,
          display: "flex",
          alignItems: "center",
          gap: 10,
          opacity: urgencyOpacity,
          transform: `translateX(${urgencyShake}px)`,
        }}
      >
        <span style={{ fontSize: 24 }}>⏰</span>
        <span
          style={{
            fontSize: 28,
            fontWeight: 600,
            color: accentColor,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
          }}
        >
          {urgencyText}
        </span>
      </div>

      {/* 角落装饰 */}
      <div
        style={{
          position: "absolute",
          top: 30,
          right: 30,
          width: 80,
          height: 80,
          border: `3px solid ${accentColor}`,
          borderRadius: "50%",
          opacity: 0.5 * neonFlicker,
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 30,
          left: 30,
          width: 60,
          height: 60,
          border: `2px solid ${accentColor}`,
          borderRadius: "50%",
          opacity: 0.3 * neonFlicker,
        }}
      />

      {/* 底部品牌 */}
      <div
        style={{
          position: "absolute",
          bottom: 25,
          opacity: 0.5,
        }}
      >
        <span
          style={{
            fontSize: 14,
            color: "rgba(255, 255, 255, 0.5)",
            letterSpacing: "0.1em",
          }}
        >
          🌟 StarMedia AI · 营销推广
        </span>
      </div>
    </AbsoluteFill>
  );
};

export default PromoVideo;