import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { theme } from "../styles/theme";

type TerminalLine = {
  type: "command" | "output" | "empty";
  text: string;
  delay?: number; // delay in seconds before this line starts
};

type TerminalProps = {
  lines: TerminalLine[];
  title?: string;
  startDelay?: number;
  typingSpeed?: number; // characters per second
};

const Cursor: React.FC<{ frame: number; visible: boolean }> = ({
  frame,
  visible,
}) => {
  const blinkFrames = 16;
  const opacity = visible
    ? interpolate(
        frame % blinkFrames,
        [0, blinkFrames / 2, blinkFrames],
        [1, 0, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      )
    : 0;

  return (
    <span
      style={{
        opacity,
        color: theme.colors.accentGreen,
        fontWeight: "bold",
      }}
    >
      █
    </span>
  );
};

export const Terminal: React.FC<TerminalProps> = ({
  lines,
  title = "Terminal",
  startDelay = 0,
  typingSpeed = 40,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const startFrame = startDelay * fps;
  const adjustedFrame = Math.max(0, frame - startFrame);
  const charsPerFrame = typingSpeed / fps;

  // Calculate what's visible at current frame
  let totalCharsTyped = adjustedFrame * charsPerFrame;
  let currentLineIndex = 0;
  let currentCharInLine = 0;

  const renderedLines: { text: string; isComplete: boolean; type: string }[] =
    [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineDelay = (line.delay || 0) * fps;
    const frameForLine = adjustedFrame - lineDelay;

    if (frameForLine < 0) {
      break;
    }

    if (line.type === "output" || line.type === "empty") {
      // Output appears instantly after previous content
      renderedLines.push({
        text: line.text,
        isComplete: true,
        type: line.type,
      });
    } else {
      // Commands are typed character by character
      const charsTypedSoFar = frameForLine * charsPerFrame;
      const charsToShow = Math.min(Math.floor(charsTypedSoFar), line.text.length);
      
      renderedLines.push({
        text: line.text.slice(0, charsToShow),
        isComplete: charsToShow >= line.text.length,
        type: line.type,
      });

      if (!renderedLines[renderedLines.length - 1].isComplete) {
        currentLineIndex = i;
        break;
      }
    }
  }

  // Find where cursor should be
  const lastTypingLine = renderedLines.findIndex(
    (l) => l.type === "command" && !l.isComplete
  );
  const showCursor =
    lastTypingLine >= 0 ||
    (renderedLines.length > 0 &&
      renderedLines[renderedLines.length - 1].type === "command");

  return (
    <div
      style={{
        width: "90%",
        maxWidth: 1000,
        backgroundColor: theme.colors.terminal,
        borderRadius: 12,
        overflow: "hidden",
        boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
        fontFamily: theme.fonts.mono,
      }}
    >
      {/* Terminal Header */}
      <div
        style={{
          backgroundColor: theme.colors.terminalHeader,
          padding: "12px 16px",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            backgroundColor: theme.colors.accentRed,
          }}
        />
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            backgroundColor: theme.colors.accentYellow,
          }}
        />
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            backgroundColor: theme.colors.accentGreen,
          }}
        />
        <span
          style={{
            marginLeft: 12,
            color: theme.colors.textMuted,
            fontSize: 14,
          }}
        >
          {title}
        </span>
      </div>

      {/* Terminal Content */}
      <div
        style={{
          padding: "20px 24px",
          minHeight: 200,
        }}
      >
        {renderedLines.map((line, index) => (
          <div
            key={index}
            style={{
              marginBottom: 8,
              fontSize: 18,
              lineHeight: 1.6,
              color:
                line.type === "command"
                  ? theme.colors.text
                  : theme.colors.textMuted,
            }}
          >
            {line.type === "command" && (
              <span style={{ color: theme.colors.accentGreen }}>❯ </span>
            )}
            <span>{line.text}</span>
            {line.type === "command" &&
              index === renderedLines.length - 1 &&
              !line.isComplete && <Cursor frame={frame} visible={true} />}
          </div>
        ))}
        {renderedLines.length > 0 &&
          renderedLines[renderedLines.length - 1].isComplete &&
          renderedLines[renderedLines.length - 1].type === "command" && (
            <div style={{ marginBottom: 8, fontSize: 18 }}>
              <span style={{ color: theme.colors.accentGreen }}>❯ </span>
              <Cursor frame={frame} visible={true} />
            </div>
          )}
      </div>
    </div>
  );
};
