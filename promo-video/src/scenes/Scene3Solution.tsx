import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { theme } from "../styles/theme";
import { Terminal } from "../components/Terminal";
import { Logo } from "../components/Logo";

export const Scene3Solution: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const showTerminal = frame > fps * 2;

  const terminalOpacity = interpolate(
    frame,
    [fps * 2, fps * 2.5],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const terminalY = interpolate(
    frame,
    [fps * 2, fps * 2.5],
    [50, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.colors.background,
        justifyContent: "flex-start",
        alignItems: "center",
        paddingTop: 80,
      }}
    >
      {/* Logo */}
      <Logo delay={0} size="large" />

      {/* Terminal */}
      {showTerminal && (
        <div
          style={{
            marginTop: 60,
            opacity: terminalOpacity,
            transform: `translateY(${terminalY}px)`,
          }}
        >
          <Terminal
            title="zsh — envister"
            startDelay={0.5}
            typingSpeed={35}
            lines={[
              { type: "command", text: "npm install -g envister" },
              { type: "output", text: "✅ Installed envister@0.0.3", delay: 1.5 },
              { type: "empty", text: "", delay: 1.8 },
              { type: "command", text: "envister pull my-project my-secret --provider gcp", delay: 2 },
              { type: "output", text: "📥 Pulled secret to .env", delay: 4 },
              { type: "output", text: "✅ Version tracked for conflict detection", delay: 4.2 },
            ]}
          />
        </div>
      )}

      {/* Tagline */}
      <div
        style={{
          position: "absolute",
          bottom: 80,
          left: 0,
          right: 0,
          textAlign: "center",
        }}
      >
        {frame > fps * 5 && (
          <div
            style={{
              opacity: interpolate(
                frame,
                [fps * 5, fps * 5.5],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              ),
            }}
          >
            <span
              style={{
                fontSize: 32,
                color: theme.colors.accent,
                fontFamily: theme.fonts.sans,
                fontWeight: 600,
              }}
            >
              One command. Any cloud. Full visibility.
            </span>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
