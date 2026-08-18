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

// 教程演示视频模板
// 时长: 10秒 (300帧 @ 30fps)
// 分辨率: 1920x1080
// 适用场景: 教程讲解、操作演示、知识科普

interface TutorialStep {
  number: number;
  title: string;
  description: string;
}

interface TutorialProps {
  title?: string;
  steps?: TutorialStep[];
  themeColor?: string;
  backgroundColor?: string;
}

export const Tutorial: React.FC<TutorialProps> = ({
  title = "快速入门教程",
  steps = [
    { number: 1, title: "第一步", description: "了解基础知识" },
    { number: 2, title: "第二步", description: "掌握核心技能" },
    { number: 3, title: "第三步", description: "实践应用" },
  ],
  themeColor = "#22c55e",
  backgroundColor = "#0c0c0c",
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // 当前激活步骤
  const activeStep = Math.floor(frame / (fps * 2.5));
  const stepProgress = (frame % (fps * 2.5)) / (fps * 2.5);

  // 标题动画
  const titleOpacity = interpolate(
    frame,
    [0, fps * 0.5, fps * 9.5, fps * 10],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const titleY = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 80 },
    from: -50,
    to: 0,
    durationInFrames: fps * 0.5,
  });

  // 进度条
  const progressWidth = interpolate(
    frame,
    [fps * 0.5, fps * 9],
    [0, 100],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // 步骤动画
  const getStepAnimation = (stepIndex: number) => {
    const isActive = activeStep === stepIndex;
    const isCompleted = activeStep > stepIndex;

    const scale = isActive
      ? spring({
          frame: frame - stepIndex * fps * 2.5,
          fps,
          config: { damping: 12, stiffness: 100 },
          from: 0.8,
          to: 1,
          durationInFrames: fps * 0.3,
        })
      : isCompleted
      ? 1
      : 0.9;

    const opacity = isActive ? 1 : isCompleted ? 0.7 : 0.4;
    const translateY = isActive ? 0 : isCompleted ? 10 : 20;

    return { scale, opacity, translateY, isActive, isCompleted };
  };

  // 连接线动画
  const lineProgress = interpolate(
    frame,
    [fps * 0.5, fps * 8],
    [0, 100],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // 背景网格动画
  const gridOffset = interpolate(frame, [0, fps * 10], [0, 20]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor,
        display: "flex",
        flexDirection: "column",
        fontFamily: "system-ui, -apple-system, sans-serif",
        overflow: "hidden",
      }}
    >
      {/* 背景网格 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
          transform: `translate(${gridOffset}px, ${gridOffset}px)`,
        }}
      />

      {/* 左侧装饰 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 8,
          background: `linear-gradient(180deg, transparent, ${themeColor}, transparent)`,
        }}
      />

      {/* 顶部进度条 */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: "rgba(255, 255, 255, 0.1)",
        }}
      >
        <div
          style={{
            width: `${progressWidth}%`,
            height: "100%",
            background: themeColor,
          }}
        />
      </div>

      {/* 标题区域 */}
      <div
        style={{
          position: "absolute",
          top: 80,
          left: 0,
          right: 0,
          textAlign: "center",
          transform: `translateY(${titleY}px)`,
          opacity: titleOpacity,
        }}
      >
        <span
          style={{
            fontSize: 20,
            color: themeColor,
            textTransform: "uppercase",
            letterSpacing: "0.2em",
            fontWeight: 600,
          }}
        >
          教程指南
        </span>
        <h1
          style={{
            fontSize: 64,
            fontWeight: 700,
            color: "#ffffff",
            margin: "15px 0 0 0",
          }}
        >
          {title}
        </h1>
      </div>

      {/* 步骤展示区域 */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: 0,
          right: 0,
          transform: "translateY(-50%)",
          display: "flex",
          justifyContent: "center",
          gap: 40,
          padding: "0 100px",
        }}
      >
        {/* 连接线 */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: 200,
            right: 200,
            height: 2,
            background: "rgba(255, 255, 255, 0.1)",
            transform: "translateY(-50%)",
          }}
        >
          <div
            style={{
              width: `${lineProgress}%`,
              height: "100%",
              background: themeColor,
            }}
          />
        </div>

        {/* 步骤卡片 */}
        {steps.map((step, index) => {
          const anim = getStepAnimation(index);
          return (
            <div
              key={index}
              style={{
                width: 280,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                opacity: anim.opacity,
                transform: `scale(${anim.scale}) translateY(${anim.translateY}px)`,
              }}
            >
              {/* 步骤数字圆圈 */}
              <div
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: "50%",
                  background: anim.isActive
                    ? themeColor
                    : anim.isCompleted
                    ? `${themeColor}80`
                    : "rgba(255, 255, 255, 0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 25,
                  boxShadow: anim.isActive
                    ? `0 0 30px ${themeColor}60`
                    : "none",
                  transition: "all 0.3s ease",
                }}
              >
                <span
                  style={{
                    fontSize: 32,
                    fontWeight: 700,
                    color: anim.isActive || anim.isCompleted ? "#ffffff" : "rgba(255,255,255,0.5)",
                  }}
                >
                  {anim.isCompleted ? "✓" : step.number}
                </span>
              </div>

              {/* 步骤标题 */}
              <h3
                style={{
                  fontSize: 28,
                  fontWeight: 600,
                  color: anim.isActive ? "#ffffff" : "rgba(255,255,255,0.7)",
                  margin: "0 0 12px 0",
                  textAlign: "center",
                }}
              >
                {step.title}
              </h3>

              {/* 步骤描述 */}
              <p
                style={{
                  fontSize: 18,
                  color: anim.isActive
                    ? "rgba(255,255,255,0.8)"
                    : "rgba(255,255,255,0.5)",
                  margin: 0,
                  textAlign: "center",
                  lineHeight: 1.5,
                }}
              >
                {step.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* 底部提示 */}
      <div
        style={{
          position: "absolute",
          bottom: 80,
          left: 0,
          right: 0,
          textAlign: "center",
          opacity: interpolate(
            frame,
            [fps * 8, fps * 9, fps * 9.5, fps * 10],
            [0, 1, 1, 0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          ),
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            padding: "15px 30px",
            borderRadius: 50,
            background: `${themeColor}20`,
            border: `1px solid ${themeColor}40`,
          }}
        >
          <span style={{ fontSize: 20 }}>🎉</span>
          <span
            style={{
              fontSize: 20,
              color: "#ffffff",
              fontWeight: 500,
            }}
          >
            恭喜完成所有步骤！
          </span>
        </div>
      </div>

      {/* 页码 */}
      <div
        style={{
          position: "absolute",
          bottom: 30,
          right: 40,
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span style={{ fontSize: 16, color: "rgba(255,255,255,0.4)" }}>
          步骤 {Math.min(activeStep + 1, steps.length)} / {steps.length}
        </span>
      </div>

      {/* 底部品牌 */}
      <div
        style={{
          position: "absolute",
          bottom: 30,
          left: 40,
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
          🌟 StarMedia AI · 教程演示
        </span>
      </div>
    </AbsoluteFill>
  );
};

export default Tutorial;