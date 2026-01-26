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

const BigTerminal: React.FC<{
  title: string;
  lines: { text: string; isCommand?: boolean }[];
  typingStartFrame: number;
  typingSpeed?: number;
  accentColor: string;
}> = ({ title, lines, typingStartFrame, typingSpeed = 18, accentColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const adjustedFrame = Math.max(0, frame - typingStartFrame);
  const charsPerFrame = typingSpeed / fps;

  // Calculate total characters for commands only
  let commandCharsSoFar = 0;
  const renderedLines = lines.map((line) => {
    if (!line.isCommand) {
      // Output lines appear instantly when we reach them
      const prevCommandChars = commandCharsSoFar;
      const shouldShow = adjustedFrame * charsPerFrame >= prevCommandChars;
      return { text: shouldShow ? line.text : "", isComplete: shouldShow, isCommand: false };
    }

    const lineStart = commandCharsSoFar;
    commandCharsSoFar += line.text.length;

    const charsTypedTotal = adjustedFrame * charsPerFrame;
    const charsInThisLine = Math.max(
      0,
      Math.min(line.text.length, charsTypedTotal - lineStart)
    );

    return {
      text: line.text.slice(0, Math.floor(charsInThisLine)),
      isComplete: charsInThisLine >= line.text.length,
      isCommand: true,
    };
  });

  const currentlyTypingIndex = renderedLines.findIndex(
    (l) => l.isCommand && !l.isComplete
  );
  const isTyping = currentlyTypingIndex >= 0;
  const cursorBlink = Math.floor(frame / 10) % 2 === 0;

  return (
    <div
      style={{
        width: 620,
        backgroundColor: theme.colors.terminal,
        borderRadius: 16,
        overflow: "hidden",
        border: `3px solid ${accentColor}`,
        boxShadow: `0 20px 60px rgba(0, 0, 0, 0.5), 0 0 30px ${accentColor}33`,
      }}
    >
      {/* Header */}
      <div
        style={{
          backgroundColor: theme.colors.terminalHeader,
          padding: "14px 18px",
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <div
          style={{
            width: 14,
            height: 14,
            borderRadius: "50%",
            backgroundColor: theme.colors.accentRed,
          }}
        />
        <div
          style={{
            width: 14,
            height: 14,
            borderRadius: "50%",
            backgroundColor: theme.colors.accentYellow,
          }}
        />
        <div
          style={{
            width: 14,
            height: 14,
            borderRadius: "50%",
            backgroundColor: theme.colors.accentGreen,
          }}
        />
        <span
          style={{
            marginLeft: 14,
            color: theme.colors.textMuted,
            fontSize: 16,
            fontFamily: theme.fonts.mono,
          }}
        >
          {title}
        </span>
      </div>

      {/* Content */}
      <div
        style={{
          padding: "24px 28px",
          fontFamily: theme.fonts.mono,
          fontSize: 20,
          lineHeight: 2,
          minHeight: 220,
        }}
      >
        {renderedLines.map((line, index) => {
          if (!line.text && !line.isCommand) return null;
          
          return (
            <div
              key={index}
              style={{
                color: line.isCommand ? theme.colors.text : theme.colors.textMuted,
              }}
            >
              {line.isCommand && (
                <span style={{ color: theme.colors.accentGreen }}>❯ </span>
              )}
              {!line.isCommand && line.text && (
                <span style={{ color: theme.colors.accentGreen, marginRight: 8 }}>✓</span>
              )}
              {line.text}
              {line.isCommand &&
                index === currentlyTypingIndex &&
                cursorBlink && (
                  <span style={{ color: accentColor, fontWeight: "bold" }}>
                    █
                  </span>
                )}
            </div>
          );
        })}
        {!isTyping && renderedLines.length > 0 && (
          <div style={{ marginTop: 8 }}>
            <span style={{ color: theme.colors.accentGreen }}>❯ </span>
            {cursorBlink && (
              <span style={{ color: accentColor, fontWeight: "bold" }}>█</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const Scene1Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Timing (in seconds) - MUCH SLOWER
  const hookAppear = 0;
  const subtitleAppear = 1.5;
  const dev1Appear = 3;
  const dev2Appear = 4;
  const terminal1Start = 5;
  const terminal2Start = 6;
  const conflictTime = 11;
  const bottomTextTime = 12.5;

  // Hook text animation
  const hookOpacity = interpolate(
    frame,
    [hookAppear * fps, (hookAppear + 0.8) * fps],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const hookScale = spring({
    frame: frame - hookAppear * fps,
    fps,
    config: { damping: 12 },
  });

  // Developer panel animations
  const dev1Spring = spring({
    frame: frame - dev1Appear * fps,
    fps,
    config: { damping: 15 },
  });

  const dev2Spring = spring({
    frame: frame - dev2Appear * fps,
    fps,
    config: { damping: 15 },
  });

  // Conflict animation
  const showConflict = frame > conflictTime * fps;
  const conflictSpring = spring({
    frame: frame - conflictTime * fps,
    fps,
    config: { damping: 8, stiffness: 120 },
  });

  const conflictShake =
    showConflict && frame < (conflictTime + 0.6) * fps
      ? Math.sin(frame * 1.5) * 5
      : 0;

  // Screen flash on conflict
  const flashOpacity =
    showConflict && frame < (conflictTime + 0.3) * fps
      ? interpolate(
          frame,
          [conflictTime * fps, (conflictTime + 0.3) * fps],
          [0.3, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 0;

  // Bottom text
  const showBottomText = frame > bottomTextTime * fps;
  const bottomTextOpacity = interpolate(
    frame,
    [bottomTextTime * fps, (bottomTextTime + 0.8) * fps],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.colors.background,
        justifyContent: "flex-start",
        alignItems: "center",
        paddingTop: 40,
      }}
    >
      {/* Flash overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: theme.colors.accentRed,
          opacity: flashOpacity,
          pointerEvents: "none",
          zIndex: 100,
        }}
      />

      {/* Big Hook Title */}
      <div
        style={{
          opacity: hookOpacity,
          transform: `scale(${hookScale})`,
          textAlign: "center",
          marginBottom: 10,
        }}
      >
        <span
          style={{
            fontSize: 56,
            fontWeight: 800,
            color: theme.colors.text,
            fontFamily: theme.fonts.sans,
          }}
        >
          The .env Problem
        </span>
      </div>

      {/* Subtitle */}
      <div style={{ marginBottom: 30 }}>
        <AnimatedText
          text="Monday morning, two developers, one secret file..."
          fontSize={28}
          color={theme.colors.textMuted}
          delay={subtitleAppear}
        />
      </div>

      {/* Main Content - Terminals */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 50,
          transform: `translateX(${conflictShake}px)`,
        }}
      >
        {/* Developer A */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 20,
            opacity: dev1Spring,
            transform: `translateY(${interpolate(dev1Spring, [0, 1], [40, 0])}px)`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              marginBottom: 8,
            }}
          >
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: "50%",
                backgroundColor: theme.colors.backgroundLight,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 44,
                border: `4px solid ${theme.colors.accent}`,
                boxShadow: `0 0 20px ${theme.colors.accent}44`,
              }}
            >
              👨‍💻
            </div>
            <span
              style={{
                color: theme.colors.text,
                fontSize: 28,
                fontFamily: theme.fonts.sans,
                fontWeight: 700,
              }}
            >
              Alice
            </span>
          </div>

          <BigTerminal
            title="alice@macbook ~/project"
            accentColor={theme.colors.accent}
            typingStartFrame={terminal1Start * fps}
            typingSpeed={15}
            lines={[
              { text: "vim .env", isCommand: true },
              { text: "DATABASE_URL=postgres://new-db", isCommand: true },
              { text: "git commit -am 'update db'", isCommand: true },
              { text: "Committed!", isCommand: false },
              { text: "git push origin main", isCommand: true },
              { text: "Pushed to main", isCommand: false },
            ]}
          />
        </div>

        {/* Center VS / Conflict */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            marginTop: 180,
          }}
        >
          {!showConflict ? (
            <div
              style={{
                opacity: Math.min(dev1Spring, dev2Spring),
                fontSize: 48,
                color: theme.colors.textMuted,
                fontWeight: 800,
              }}
            >
              VS
            </div>
          ) : (
            <div
              style={{
                opacity: conflictSpring,
                transform: `scale(${conflictSpring})`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  width: 120,
                  height: 120,
                  borderRadius: "50%",
                  backgroundColor: theme.colors.accentRed,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: `0 0 60px ${theme.colors.accentRed}, 0 0 100px ${theme.colors.accentRed}66`,
                }}
              >
                <span style={{ fontSize: 60 }}>💥</span>
              </div>
              <span
                style={{
                  marginTop: 20,
                  fontSize: 24,
                  color: theme.colors.accentRed,
                  fontFamily: theme.fonts.sans,
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: 3,
                }}
              >
                CONFLICT!
              </span>
            </div>
          )}
        </div>

        {/* Developer B */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 20,
            opacity: dev2Spring,
            transform: `translateY(${interpolate(dev2Spring, [0, 1], [40, 0])}px)`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              marginBottom: 8,
            }}
          >
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: "50%",
                backgroundColor: theme.colors.backgroundLight,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 44,
                border: `4px solid ${theme.colors.accentPurple}`,
                boxShadow: `0 0 20px ${theme.colors.accentPurple}44`,
              }}
            >
              👩‍💻
            </div>
            <span
              style={{
                color: theme.colors.text,
                fontSize: 28,
                fontFamily: theme.fonts.sans,
                fontWeight: 700,
              }}
            >
              Bob
            </span>
          </div>

          <BigTerminal
            title="bob@macbook ~/project"
            accentColor={theme.colors.accentPurple}
            typingStartFrame={terminal2Start * fps}
            typingSpeed={15}
            lines={[
              { text: "vim .env", isCommand: true },
              { text: "API_KEY=sk-new-secret-123", isCommand: true },
              { text: "git commit -am 'update api'", isCommand: true },
              { text: "Committed!", isCommand: false },
              { text: "git push origin main", isCommand: true },
              { text: "Pushed to main", isCommand: false },
            ]}
          />
        </div>
      </div>

      {/* Bottom Text */}
      <div
        style={{
          position: "absolute",
          bottom: 60,
          left: 0,
          right: 0,
          textAlign: "center",
          opacity: bottomTextOpacity,
        }}
      >
        <span
          style={{
            fontSize: 36,
            color: theme.colors.accentRed,
            fontFamily: theme.fonts.sans,
            fontWeight: 700,
          }}
        >
          Alice's DATABASE_URL is gone forever 😱
        </span>
      </div>
    </AbsoluteFill>
  );
};
