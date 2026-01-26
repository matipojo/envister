import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { theme } from "../styles/theme";
import { AnimatedText } from "../components/AnimatedText";

const painPoints = [
  { icon: "📋", text: "Copy-paste from cloud console", delay: 0.3 },
  { icon: "🤷", text: '"Who changed this?"', delay: 0.9 },
  { icon: "💥", text: "Overwrites without warning", delay: 1.5 },
  { icon: "🔀", text: "Different UIs for GCP and AWS", delay: 2.1 },
  { icon: "🔥", text: "Conflicts break production", delay: 2.7 },
];

export const Scene2PainPoints: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.colors.background,
        justifyContent: "center",
        alignItems: "center",
        padding: 80,
      }}
    >
      {/* Title */}
      <div
        style={{
          position: "absolute",
          top: 80,
          left: 0,
          right: 0,
          textAlign: "center",
        }}
      >
        <AnimatedText
          text="Managing secrets is painful"
          fontSize={48}
          color={theme.colors.text}
          fontWeight={700}
        />
      </div>

      {/* Pain Points List */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 24,
          maxWidth: 800,
        }}
      >
        {painPoints.map((point, index) => {
          const delayFrames = point.delay * fps;
          
          const entrySpring = spring({
            frame: frame - delayFrames,
            fps,
            config: { damping: 200 },
          });

          const xOpacity = interpolate(
            frame - delayFrames - fps * 0.3,
            [0, fps * 0.2],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          );

          const translateX = interpolate(entrySpring, [0, 1], [-50, 0]);

          return (
            <div
              key={index}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 24,
                opacity: entrySpring,
                transform: `translateX(${translateX}px)`,
              }}
            >
              {/* X Mark */}
              <div
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 8,
                  backgroundColor: `rgba(248, 81, 73, ${0.2 * xOpacity})`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: xOpacity,
                }}
              >
                <span
                  style={{
                    color: theme.colors.accentRed,
                    fontSize: 28,
                    fontWeight: "bold",
                  }}
                >
                  ✕
                </span>
              </div>

              {/* Icon */}
              <span style={{ fontSize: 36 }}>{point.icon}</span>

              {/* Text */}
              <span
                style={{
                  fontSize: 28,
                  color: theme.colors.text,
                  fontFamily: theme.fonts.sans,
                  fontWeight: 500,
                }}
              >
                {point.text}
              </span>
            </div>
          );
        })}
      </div>

      {/* Bottom Question */}
      <div
        style={{
          position: "absolute",
          bottom: 100,
          left: 0,
          right: 0,
          textAlign: "center",
        }}
      >
        <AnimatedText
          text="Sound familiar?"
          fontSize={36}
          color={theme.colors.textMuted}
          delay={4}
        />
      </div>
    </AbsoluteFill>
  );
};
