import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { theme } from "../styles/theme";
import { Logo } from "../components/Logo";
import { AnimatedText } from "../components/AnimatedText";

export const Scene5CTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const installCommandSpring = spring({
    frame: frame - fps * 1.5,
    fps,
    config: { damping: 200 },
  });

  const linksOpacity = interpolate(
    frame,
    [fps * 3, fps * 3.5],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.colors.background,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {/* Background Gradient */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at 50% 30%, rgba(88, 166, 255, 0.1) 0%, transparent 50%)`,
        }}
      />

      {/* Main Content */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 40,
          zIndex: 1,
        }}
      >
        {/* Tagline */}
        <AnimatedText
          text="Stop fighting your .env files"
          fontSize={56}
          color={theme.colors.text}
          fontWeight={700}
          delay={0}
        />

        <AnimatedText
          text="Start collaborating"
          fontSize={42}
          color={theme.colors.accent}
          fontWeight={600}
          delay={0.3}
        />

        {/* Install Command */}
        <div
          style={{
            marginTop: 40,
            opacity: installCommandSpring,
            transform: `translateY(${interpolate(installCommandSpring, [0, 1], [20, 0])}px)`,
          }}
        >
          <div
            style={{
              backgroundColor: theme.colors.terminal,
              padding: "20px 40px",
              borderRadius: 12,
              fontFamily: theme.fonts.mono,
              fontSize: 28,
              display: "flex",
              alignItems: "center",
              gap: 16,
              border: `2px solid ${theme.colors.accent}`,
              boxShadow: `0 0 40px rgba(88, 166, 255, 0.2)`,
            }}
          >
            <span style={{ color: theme.colors.accentGreen }}>$</span>
            <span style={{ color: theme.colors.text }}>
              npm install -g envister
            </span>
          </div>
        </div>

        {/* Links */}
        <div
          style={{
            marginTop: 40,
            display: "flex",
            gap: 60,
            opacity: linksOpacity,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <span style={{ fontSize: 32 }}>⭐</span>
            <span
              style={{
                fontSize: 22,
                color: theme.colors.text,
                fontFamily: theme.fonts.sans,
              }}
            >
              github.com/matipojo/envister
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <span style={{ fontSize: 32 }}>📦</span>
            <span
              style={{
                fontSize: 22,
                color: theme.colors.text,
                fontFamily: theme.fonts.sans,
              }}
            >
              npmjs.com/package/envister
            </span>
          </div>
        </div>
      </div>

      {/* Logo at bottom */}
      <div
        style={{
          position: "absolute",
          bottom: 60,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <Logo delay={4} size="small" />
      </div>
    </AbsoluteFill>
  );
};
