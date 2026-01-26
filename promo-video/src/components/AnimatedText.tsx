import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../styles/theme";

type AnimatedTextProps = {
  text: string;
  fontSize?: number;
  color?: string;
  fontWeight?: number;
  delay?: number;
  type?: "fade" | "slide" | "spring";
};

export const AnimatedText: React.FC<AnimatedTextProps> = ({
  text,
  fontSize = 48,
  color = theme.colors.text,
  fontWeight = 600,
  delay = 0,
  type = "spring",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const delayFrames = delay * fps;

  let opacity = 1;
  let translateY = 0;

  if (type === "fade") {
    opacity = interpolate(frame - delayFrames, [0, fps * 0.5], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (type === "slide") {
    opacity = interpolate(frame - delayFrames, [0, fps * 0.3], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    translateY = interpolate(frame - delayFrames, [0, fps * 0.5], [30, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else {
    const springValue = spring({
      frame: frame - delayFrames,
      fps,
      config: { damping: 200 },
    });
    opacity = springValue;
    translateY = interpolate(springValue, [0, 1], [40, 0]);
  }

  return (
    <div
      style={{
        fontSize,
        fontWeight,
        color,
        fontFamily: theme.fonts.sans,
        opacity,
        transform: `translateY(${translateY}px)`,
      }}
    >
      {text}
    </div>
  );
};

export const TypewriterText: React.FC<{
  text: string;
  fontSize?: number;
  color?: string;
  delay?: number;
  speed?: number;
}> = ({
  text,
  fontSize = 32,
  color = theme.colors.text,
  delay = 0,
  speed = 30,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const delayFrames = delay * fps;
  const adjustedFrame = Math.max(0, frame - delayFrames);
  const charsPerFrame = speed / fps;
  const charsToShow = Math.min(Math.floor(adjustedFrame * charsPerFrame), text.length);

  const blinkFrames = 16;
  const cursorOpacity = interpolate(
    frame % blinkFrames,
    [0, blinkFrames / 2, blinkFrames],
    [1, 0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <span
      style={{
        fontSize,
        color,
        fontFamily: theme.fonts.mono,
      }}
    >
      {text.slice(0, charsToShow)}
      {charsToShow < text.length && (
        <span style={{ opacity: cursorOpacity }}>█</span>
      )}
    </span>
  );
};
