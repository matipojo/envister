import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../styles/theme";

type DiffLine = {
  type: "added" | "removed" | "unchanged" | "header" | "modified";
  text: string;
  oldValue?: string;
  newValue?: string;
};

type DiffViewProps = {
  lines: DiffLine[];
  title?: string;
  delay?: number;
  staggerDelay?: number;
};

export const DiffView: React.FC<DiffViewProps> = ({
  lines,
  title = "Changes Summary",
  delay = 0,
  staggerDelay = 0.1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const delayFrames = delay * fps;
  const staggerFrames = staggerDelay * fps;

  return (
    <div
      style={{
        width: "90%",
        maxWidth: 900,
        backgroundColor: theme.colors.backgroundLight,
        borderRadius: 12,
        overflow: "hidden",
        fontFamily: theme.fonts.mono,
        boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "16px 24px",
          borderBottom: `1px solid ${theme.colors.terminal}`,
          fontSize: 16,
          color: theme.colors.textMuted,
        }}
      >
        📋 {title}
      </div>

      {/* Diff Content */}
      <div style={{ padding: "16px 24px" }}>
        {lines.map((line, index) => {
          const lineDelay = delayFrames + index * staggerFrames;
          const lineSpring = spring({
            frame: frame - lineDelay,
            fps,
            config: { damping: 200 },
          });

          const opacity = lineSpring;
          const translateX = interpolate(lineSpring, [0, 1], [-20, 0]);

          let bgColor = "transparent";
          let textColor = theme.colors.text;
          let prefix = "";
          let icon = "";

          switch (line.type) {
            case "added":
              bgColor = "rgba(63, 185, 80, 0.15)";
              textColor = theme.colors.accentGreen;
              prefix = "+";
              icon = "🆕";
              break;
            case "removed":
              bgColor = "rgba(248, 81, 73, 0.15)";
              textColor = theme.colors.accentRed;
              prefix = "-";
              icon = "🗑️";
              break;
            case "modified":
              bgColor = "rgba(210, 153, 34, 0.15)";
              textColor = theme.colors.accentYellow;
              prefix = "~";
              icon = "🔄";
              break;
            case "header":
              textColor = theme.colors.textMuted;
              break;
          }

          return (
            <div
              key={index}
              style={{
                opacity,
                transform: `translateX(${translateX}px)`,
                padding: "8px 12px",
                marginBottom: 4,
                borderRadius: 6,
                backgroundColor: bgColor,
                fontSize: 16,
                lineHeight: 1.6,
              }}
            >
              {line.type === "header" ? (
                <span style={{ color: textColor, fontWeight: 600 }}>
                  {line.text}
                </span>
              ) : line.type === "modified" ? (
                <div>
                  <span style={{ color: theme.colors.textMuted }}>
                    {icon} {line.text}
                  </span>
                  {line.oldValue && (
                    <div style={{ marginLeft: 24, marginTop: 4 }}>
                      <span style={{ color: theme.colors.accentRed }}>
                        - {line.oldValue}
                      </span>
                    </div>
                  )}
                  {line.newValue && (
                    <div style={{ marginLeft: 24 }}>
                      <span style={{ color: theme.colors.accentGreen }}>
                        + {line.newValue}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <span style={{ color: textColor }}>
                  {icon && <span style={{ marginRight: 8 }}>{icon}</span>}
                  {prefix && <span style={{ marginRight: 8 }}>{prefix}</span>}
                  {line.text}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
