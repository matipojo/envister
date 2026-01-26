import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../styles/theme";

type LogoProps = {
  delay?: number;
  size?: "small" | "medium" | "large";
};

export const Logo: React.FC<LogoProps> = ({ delay = 0, size = "large" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const delayFrames = delay * fps;

  const scaleSpring = spring({
    frame: frame - delayFrames,
    fps,
    config: { damping: 12, stiffness: 100 },
  });

  const opacity = interpolate(
    frame - delayFrames,
    [0, fps * 0.3],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const fontSize = size === "large" ? 96 : size === "medium" ? 64 : 48;
  const subtitleSize = size === "large" ? 28 : size === "medium" ? 20 : 16;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 16,
        opacity,
        transform: `scale(${scaleSpring})`,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
        }}
      >
        <span style={{ fontSize: fontSize * 0.8 }}>🔐</span>
        <span
          style={{
            fontSize,
            fontWeight: 800,
            fontFamily: theme.fonts.sans,
            background: `linear-gradient(135deg, ${theme.colors.accent} 0%, ${theme.colors.accentPurple} 100%)`,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          Envister
        </span>
      </div>
      <span
        style={{
          fontSize: subtitleSize,
          color: theme.colors.textMuted,
          fontFamily: theme.fonts.sans,
          fontWeight: 500,
        }}
      >
        Your Environment Variable Minister
      </span>
    </div>
  );
};
