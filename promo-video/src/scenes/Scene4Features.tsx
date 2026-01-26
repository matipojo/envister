import React from "react";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { theme } from "../styles/theme";
import { DiffView } from "../components/DiffView";
import { AnimatedText } from "../components/AnimatedText";

const FeatureChangeDetection: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.colors.background,
        justifyContent: "center",
        alignItems: "center",
        padding: 60,
      }}
    >
      {/* Title */}
      <div
        style={{
          position: "absolute",
          top: 60,
          left: 0,
          right: 0,
          textAlign: "center",
        }}
      >
        <AnimatedText
          text="🔍 Smart Change Detection"
          fontSize={42}
          color={theme.colors.text}
          fontWeight={700}
        />
      </div>

      {/* Diff View */}
      <DiffView
        title="envister push"
        delay={0.5}
        staggerDelay={0.15}
        lines={[
          { type: "header", text: "🆕 New keys (1):" },
          { type: "added", text: "NEW_FEATURE_FLAG=enabled" },
          { type: "header", text: "" },
          { type: "header", text: "🔄 Updated keys (1):" },
          {
            type: "modified",
            text: "DATABASE_URL",
            oldValue: "postgres://old-host/db",
            newValue: "postgres://new-host/db",
          },
          { type: "header", text: "" },
          { type: "header", text: "🗑️ Deleted keys (1):" },
          { type: "removed", text: "DEPRECATED_KEY=old_value" },
        ]}
      />

      {/* Subtitle */}
      <div
        style={{
          position: "absolute",
          bottom: 80,
          left: 0,
          right: 0,
          textAlign: "center",
        }}
      >
        <AnimatedText
          text="See exactly what changes before it happens"
          fontSize={28}
          color={theme.colors.textMuted}
          delay={2.5}
        />
      </div>
    </AbsoluteFill>
  );
};

const FeatureConflictResolution: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const timelineProgress = interpolate(
    frame,
    [fps * 0.5, fps * 3],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const showConflict = frame > fps * 3.5;

  const conflictSpring = spring({
    frame: frame - fps * 3.5,
    fps,
    config: { damping: 8 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.colors.background,
        justifyContent: "center",
        alignItems: "center",
        padding: 60,
      }}
    >
      {/* Title */}
      <div
        style={{
          position: "absolute",
          top: 60,
          left: 0,
          right: 0,
          textAlign: "center",
        }}
      >
        <AnimatedText
          text="🔥 Three-Way Merge Conflict Resolution"
          fontSize={42}
          color={theme.colors.text}
          fontWeight={700}
        />
      </div>

      {/* Timeline Visualization */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 40,
          marginTop: 40,
        }}
      >
        {/* Timeline */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            position: "relative",
          }}
        >
          {/* Timeline Line */}
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: 60,
              right: 60,
              height: 4,
              backgroundColor: theme.colors.backgroundLight,
              transform: "translateY(-50%)",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${timelineProgress * 100}%`,
                backgroundColor: theme.colors.accent,
                borderRadius: 2,
              }}
            />
          </div>

          {/* Timeline Points */}
          {[
            { label: "You pull v3", icon: "📥", progress: 0.1 },
            { label: "Alice pushes v4", icon: "📤", progress: 0.5 },
            { label: "You try to push", icon: "⚠️", progress: 0.9 },
          ].map((point, index) => {
            const isActive = timelineProgress >= point.progress;
            const pointSpring = spring({
              frame: frame - fps * (0.5 + point.progress * 2.5),
              fps,
              config: { damping: 15 },
            });

            return (
              <div
                key={index}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 12,
                  minWidth: 180,
                  opacity: pointSpring,
                  transform: `scale(${pointSpring})`,
                  zIndex: 1,
                }}
              >
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: "50%",
                    backgroundColor: isActive
                      ? theme.colors.accent
                      : theme.colors.backgroundLight,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 28,
                    border: `3px solid ${isActive ? theme.colors.accent : theme.colors.textMuted}`,
                  }}
                >
                  {point.icon}
                </div>
                <span
                  style={{
                    fontSize: 16,
                    color: theme.colors.text,
                    fontFamily: theme.fonts.sans,
                    fontWeight: 500,
                    textAlign: "center",
                  }}
                >
                  {point.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Conflict Alert */}
        {showConflict && (
          <div
            style={{
              marginTop: 40,
              padding: "24px 48px",
              backgroundColor: `rgba(248, 81, 73, 0.15)`,
              borderRadius: 12,
              border: `2px solid ${theme.colors.accentRed}`,
              transform: `scale(${conflictSpring})`,
              display: "flex",
              alignItems: "center",
              gap: 16,
            }}
          >
            <span style={{ fontSize: 36 }}>🔥</span>
            <span
              style={{
                fontSize: 28,
                color: theme.colors.accentRed,
                fontWeight: 700,
                fontFamily: theme.fonts.sans,
              }}
            >
              CONFLICT DETECTED!
            </span>
          </div>
        )}

        {/* Three-way merge boxes */}
        {frame > fps * 4.5 && (
          <div
            style={{
              display: "flex",
              gap: 24,
              marginTop: 20,
              opacity: interpolate(
                frame,
                [fps * 4.5, fps * 5],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              ),
            }}
          >
            {[
              { label: "BASE (v3)", color: theme.colors.textMuted },
              { label: "REMOTE (v4)", color: theme.colors.accentPurple },
              { label: "LOCAL (yours)", color: theme.colors.accentGreen },
            ].map((box, index) => (
              <div
                key={index}
                style={{
                  padding: "16px 24px",
                  backgroundColor: theme.colors.backgroundLight,
                  borderRadius: 8,
                  border: `2px solid ${box.color}`,
                }}
              >
                <span
                  style={{
                    fontSize: 18,
                    color: box.color,
                    fontFamily: theme.fonts.mono,
                    fontWeight: 600,
                  }}
                >
                  {box.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Subtitle */}
      <div
        style={{
          position: "absolute",
          bottom: 60,
          left: 0,
          right: 0,
          textAlign: "center",
        }}
      >
        <AnimatedText
          text="Git-style conflict resolution for your secrets"
          fontSize={28}
          color={theme.colors.textMuted}
          delay={5.5}
        />
      </div>
    </AbsoluteFill>
  );
};

const FeatureMultiCloud: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const gcpSpring = spring({
    frame: frame - fps * 0.3,
    fps,
    config: { damping: 15 },
  });

  const awsSpring = spring({
    frame: frame - fps * 0.6,
    fps,
    config: { damping: 15 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.colors.background,
        justifyContent: "center",
        alignItems: "center",
        padding: 60,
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
          text="🌐 Multi-Cloud Support"
          fontSize={48}
          color={theme.colors.text}
          fontWeight={700}
        />
      </div>

      {/* Cloud Icons */}
      <div
        style={{
          display: "flex",
          gap: 100,
          alignItems: "center",
        }}
      >
        {/* GCP */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 20,
            transform: `scale(${gcpSpring})`,
            opacity: gcpSpring,
          }}
        >
          <div
            style={{
              width: 150,
              height: 150,
              borderRadius: 24,
              backgroundColor: theme.colors.backgroundLight,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 80,
              border: `3px solid ${theme.colors.accent}`,
            }}
          >
            ☁️
          </div>
          <span
            style={{
              fontSize: 24,
              color: theme.colors.text,
              fontFamily: theme.fonts.sans,
              fontWeight: 600,
            }}
          >
            GCP Secret Manager
          </span>
        </div>

        {/* Plus */}
        <span
          style={{
            fontSize: 60,
            color: theme.colors.textMuted,
            opacity: awsSpring,
          }}
        >
          +
        </span>

        {/* AWS */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 20,
            transform: `scale(${awsSpring})`,
            opacity: awsSpring,
          }}
        >
          <div
            style={{
              width: 150,
              height: 150,
              borderRadius: 24,
              backgroundColor: theme.colors.backgroundLight,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 80,
              border: `3px solid ${theme.colors.accentYellow}`,
            }}
          >
            🔶
          </div>
          <span
            style={{
              fontSize: 24,
              color: theme.colors.text,
              fontFamily: theme.fonts.sans,
              fontWeight: 600,
            }}
          >
            AWS Secrets Manager
          </span>
        </div>
      </div>

      {/* Subtitle */}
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
          text="One CLI. Any cloud."
          fontSize={36}
          color={theme.colors.accent}
          delay={1}
        />
      </div>
    </AbsoluteFill>
  );
};

export const Scene4Features: React.FC = () => {
  const { fps } = useVideoConfig();

  // Each feature section duration
  const changeDetectionDuration = 9 * fps;
  const conflictDuration = 11 * fps;
  const multiCloudDuration = 5 * fps;

  return (
    <AbsoluteFill>
      <Sequence durationInFrames={changeDetectionDuration} premountFor={fps}>
        <FeatureChangeDetection />
      </Sequence>
      <Sequence
        from={changeDetectionDuration}
        durationInFrames={conflictDuration}
        premountFor={fps}
      >
        <FeatureConflictResolution />
      </Sequence>
      <Sequence
        from={changeDetectionDuration + conflictDuration}
        durationInFrames={multiCloudDuration}
        premountFor={fps}
      >
        <FeatureMultiCloud />
      </Sequence>
    </AbsoluteFill>
  );
};
