import React from "react";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Easing,
  staticFile,
} from "remotion";
import { Audio } from "@remotion/media";
import { theme } from "../styles/theme";

// Smooth easing for all animations
const smoothConfig = { damping: 200 };
const bouncyConfig = { damping: 12, stiffness: 100 };

// ============ BIG MOBILE TERMINAL ============
const MobileTerminal: React.FC<{
  lines: { text: string; color?: string; prefix?: string }[];
  startFrame: number;
  lineDelay?: number;
}> = ({ lines, startFrame, lineDelay = 0.6 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        width: "100%",
        backgroundColor: theme.colors.terminal,
        borderRadius: 32,
        padding: "36px 40px",
        border: `4px solid ${theme.colors.backgroundLight}`,
      }}
    >
      {lines.map((line, index) => {
        const lineStart = startFrame + index * lineDelay * fps;
        const lineOpacity = interpolate(
          frame,
          [lineStart, lineStart + fps * 0.4],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) }
        );
        const lineY = interpolate(
          frame,
          [lineStart, lineStart + fps * 0.4],
          [20, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) }
        );

        return (
          <div
            key={index}
            style={{
              opacity: lineOpacity,
              transform: `translateY(${lineY}px)`,
              fontSize: 36,
              fontFamily: theme.fonts.mono,
              color: line.color || theme.colors.text,
              marginBottom: 20,
              lineHeight: 1.4,
            }}
          >
            {line.prefix && (
              <span style={{ color: theme.colors.accentGreen, marginRight: 16 }}>
                {line.prefix}
              </span>
            )}
            {line.text}
          </div>
        );
      })}
    </div>
  );
};

// ============ SCENE 1: THE PROBLEM - SHARING ENV FILES ============
// EXACT VOICE TIMING (from ElevenLabs):
//   sharing_dot_env: 1.39s
//   Alice_sends: 6.69s
//   Bob_sends: 7.98s
//   which_one: 10.99s
//   app_crashes: 13.47s
//   missing_environment: 14.91s
//   been_there: 17.32s
const TikTokProblemScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Title animation - at "sharing dot env" (1.39s)
  const titleProgress = spring({ frame: frame - fps * 1.39, fps, config: bouncyConfig });

  // Message animations - EXACT voice timing
  const msg1Progress = spring({ frame: frame - fps * 6.69, fps, config: smoothConfig });   // "Alice sends" 6.69s
  const msg2Progress = spring({ frame: frame - fps * 7.98, fps, config: smoothConfig });   // "Bob sends" 7.98s
  const msg3Progress = spring({ frame: frame - fps * 10.99, fps, config: smoothConfig });  // "which one" 10.99s

  // Error animation - synced with "app crashes" at 13.47s
  const errorTime = fps * 13.47;
  const showError = frame > errorTime;
  const errorProgress = spring({ frame: frame - errorTime, fps, config: bouncyConfig });

  // Screen shake on error
  const shakeIntensity = showError && frame < errorTime + fps * 0.5
    ? interpolate(frame, [errorTime, errorTime + fps * 0.5], [10, 0], { extrapolateRight: "clamp" })
    : 0;
  const shake = Math.sin(frame * 3) * shakeIntensity;

  // Flash
  const flashOpacity = showError
    ? interpolate(frame, [errorTime, errorTime + fps * 0.3], [0.5, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.background }}>
      {/* Flash overlay */}
      <div style={{ position: "absolute", inset: 0, backgroundColor: theme.colors.accentRed, opacity: flashOpacity, zIndex: 100 }} />

      <div style={{ padding: 50, height: "100%", transform: `translateX(${shake}px)` }}>
        {/* Big Title */}
        <div style={{ textAlign: "center", marginTop: 60, opacity: titleProgress, transform: `scale(${interpolate(titleProgress, [0, 1], [0.8, 1])})` }}>
          <span style={{ fontSize: 64, fontWeight: 800, color: theme.colors.text, fontFamily: theme.fonts.sans, display: "block", marginBottom: 16 }}>
            Sharing Secrets
          </span>
          <span style={{ fontSize: 36, color: theme.colors.textMuted, fontFamily: theme.fonts.sans }}>
            via Slack, email, notes...
          </span>
        </div>

        {/* Chat Messages */}
        <div style={{ marginTop: 60, display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Message 1 - Alice sends */}
          <div style={{ opacity: msg1Progress, transform: `translateX(${interpolate(msg1Progress, [0, 1], [-40, 0])}px)`, alignSelf: "flex-start", maxWidth: "85%" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 12 }}>
              <div style={{ width: 60, height: 60, borderRadius: "50%", backgroundColor: theme.colors.backgroundLight, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, border: `3px solid ${theme.colors.accent}` }}>
                👨‍💻
              </div>
              <span style={{ fontSize: 28, fontWeight: 600, color: theme.colors.textMuted, fontFamily: theme.fonts.sans }}>Alice</span>
            </div>
            <div style={{ backgroundColor: theme.colors.accent, borderRadius: 24, borderTopLeftRadius: 8, padding: "24px 32px" }}>
              <span style={{ fontSize: 32, color: "white", fontFamily: theme.fonts.sans }}>
                "Here's the latest .env 📎"
              </span>
            </div>
          </div>

          {/* Message 2 - Bob sends */}
          <div style={{ opacity: msg2Progress, transform: `translateX(${interpolate(msg2Progress, [0, 1], [40, 0])}px)`, alignSelf: "flex-end", maxWidth: "85%" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 12, justifyContent: "flex-end" }}>
              <span style={{ fontSize: 28, fontWeight: 600, color: theme.colors.textMuted, fontFamily: theme.fonts.sans }}>Bob</span>
              <div style={{ width: 60, height: 60, borderRadius: "50%", backgroundColor: theme.colors.backgroundLight, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, border: `3px solid ${theme.colors.accentPurple}` }}>
                👩‍💻
              </div>
            </div>
            <div style={{ backgroundColor: theme.colors.accentPurple, borderRadius: 24, borderTopRightRadius: 8, padding: "24px 32px" }}>
              <span style={{ fontSize: 32, color: "white", fontFamily: theme.fonts.sans }}>
                "Wait I have a newer one 📎"
              </span>
            </div>
          </div>

          {/* Message 3 - Confusion */}
          <div style={{ opacity: msg3Progress, transform: `translateX(${interpolate(msg3Progress, [0, 1], [-40, 0])}px)`, alignSelf: "flex-start", maxWidth: "85%" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 12 }}>
              <div style={{ width: 60, height: 60, borderRadius: "50%", backgroundColor: theme.colors.backgroundLight, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, border: `3px solid ${theme.colors.accent}` }}>
                👨‍💻
              </div>
              <span style={{ fontSize: 28, fontWeight: 600, color: theme.colors.textMuted, fontFamily: theme.fonts.sans }}>Alice</span>
            </div>
            <div style={{ backgroundColor: theme.colors.backgroundLight, borderRadius: 24, borderTopLeftRadius: 8, padding: "24px 32px", border: `2px solid ${theme.colors.textMuted}` }}>
              <span style={{ fontSize: 32, color: theme.colors.text, fontFamily: theme.fonts.sans }}>
                "Which one is correct? 🤔"
              </span>
            </div>
          </div>
        </div>

        {/* Error Terminal */}
        {showError && (
          <div style={{ position: "absolute", bottom: 100, left: 50, right: 50, transform: `scale(${errorProgress})`, opacity: errorProgress }}>
            <div style={{ backgroundColor: theme.colors.terminal, borderRadius: 24, padding: "32px 40px", border: `4px solid ${theme.colors.accentRed}`, boxShadow: `0 0 40px ${theme.colors.accentRed}44` }}>
              <div style={{ fontSize: 28, color: theme.colors.textMuted, fontFamily: theme.fonts.mono, marginBottom: 16 }}>
                $ npm start
              </div>
              <div style={{ fontSize: 36, color: theme.colors.accentRed, fontFamily: theme.fonts.mono, fontWeight: 600 }}>
                ❌ Error: DATABASE_URL is not defined
              </div>
            </div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// ============ SCENE 2: THE SOLUTION ============
// EXACT VOICE TIMING (relative to scene start at 19.82s):
//   Envister: 0s (19.82 - 19.82)
//   one_command: 4.08s (23.90 - 19.82)
//   from_the_cloud: 7.03s (26.85 - 19.82)
//   AWS: 8.89s (28.71 - 19.82)
const TikTokSolutionScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoProgress = spring({ frame, fps, config: bouncyConfig });  // "Envister" at 0s
  const terminalOpacity = interpolate(frame, [fps * 4.08, fps * 4.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });  // "one command" 4.08s
  const terminalY = interpolate(frame, [fps * 4.08, fps * 5], [60, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });
  const taglineOpacity = interpolate(frame, [fps * 8.89, fps * 9.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });  // "AWS" 8.89s

  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.background }}>
      {/* Gradient glow */}
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 50% 25%, rgba(88, 166, 255, 0.15) 0%, transparent 50%)` }} />

      <div style={{ padding: 50, height: "100%" }}>
        {/* Logo - BIG */}
        <div style={{ textAlign: "center", marginTop: 80, transform: `scale(${logoProgress})` }}>
          <div style={{ fontSize: 120, marginBottom: 20 }}>🔐</div>
          <span style={{ fontSize: 80, fontWeight: 800, fontFamily: theme.fonts.sans, background: `linear-gradient(135deg, ${theme.colors.accent} 0%, ${theme.colors.accentPurple} 100%)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
            Envister
          </span>
          <div style={{ fontSize: 32, color: theme.colors.textMuted, fontFamily: theme.fonts.sans, marginTop: 16 }}>
            Sync secrets from the cloud
          </div>
        </div>

        {/* Terminal */}
        <div style={{ marginTop: 80, opacity: terminalOpacity, transform: `translateY(${terminalY}px)` }}>
          <MobileTerminal
            startFrame={fps * 3}
            lineDelay={0.8}
            lines={[
              { text: "npm i -g envister", prefix: "$" },
              { text: "envister pull my-secret", prefix: "$" },
              { text: "Synced from cloud", prefix: "✓", color: theme.colors.accentGreen },
              { text: "Everyone has same .env", prefix: "✓", color: theme.colors.accentGreen },
            ]}
          />
        </div>

        {/* Tagline */}
        <div style={{ position: "absolute", bottom: 120, left: 50, right: 50, textAlign: "center", opacity: taglineOpacity }}>
          <span style={{ fontSize: 44, color: theme.colors.accent, fontFamily: theme.fonts.sans, fontWeight: 700 }}>
            Single source of truth
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ============ SCENE 3: CHANGE DETECTION ============
// EXACT VOICE TIMING (relative to scene start at 31.57s):
//   BEST_part: 0s (31.57 - 31.57)
//   what_s_different: 3.85s (35.42 - 31.57)
//   New_stuff: 5.07s (36.64 - 31.57)
//   deleted_stuff: 5.81s (37.38 - 31.57)
const TikTokDiffScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleProgress = spring({ frame, fps, config: smoothConfig });  // "BEST part" at 0s

  // Changes appear at EXACT voice timing
  const changes = [
    { icon: "🆕", label: "Added", value: "NEW_FEATURE=true", color: theme.colors.accentGreen, delay: 3.85 },    // "what's different" 3.85s
    { icon: "🔄", label: "Changed", value: "DATABASE_URL", color: theme.colors.accentYellow, delay: 5.07 },     // "New stuff" 5.07s
    { icon: "🗑️", label: "Removed", value: "OLD_KEY", color: theme.colors.accentRed, delay: 5.81 },             // "deleted stuff" 5.81s
  ];

  const promptOpacity = interpolate(frame, [fps * 6.5, fps * 7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const bottomOpacity = interpolate(frame, [fps * 7, fps * 7.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.background }}>
      <div style={{ padding: 50, height: "100%" }}>
        {/* Title */}
        <div style={{ textAlign: "center", marginTop: 80, opacity: titleProgress }}>
          <span style={{ fontSize: 64, fontWeight: 800, color: theme.colors.text, fontFamily: theme.fonts.sans, display: "block", marginBottom: 16 }}>
            See Changes
          </span>
          <span style={{ fontSize: 64, fontWeight: 800, color: theme.colors.accent, fontFamily: theme.fonts.sans }}>
            Before You Push
          </span>
        </div>

        {/* Change Cards */}
        <div style={{ marginTop: 80, display: "flex", flexDirection: "column", gap: 28 }}>
          {changes.map((change, index) => {
            const cardStart = change.delay * fps;
            const cardProgress = spring({ frame: frame - cardStart, fps, config: smoothConfig });
            const cardScale = interpolate(cardProgress, [0, 1], [0.9, 1]);

            return (
              <div
                key={index}
                style={{
                  opacity: cardProgress,
                  transform: `scale(${cardScale})`,
                  backgroundColor: `${change.color}15`,
                  borderRadius: 28,
                  padding: "32px 40px",
                  border: `4px solid ${change.color}`,
                  display: "flex",
                  alignItems: "center",
                  gap: 28,
                }}
              >
                <span style={{ fontSize: 56 }}>{change.icon}</span>
                <div>
                  <span style={{ fontSize: 28, color: change.color, fontFamily: theme.fonts.sans, fontWeight: 600, display: "block", marginBottom: 8 }}>
                    {change.label}
                  </span>
                  <span style={{ fontSize: 36, color: theme.colors.text, fontFamily: theme.fonts.mono }}>
                    {change.value}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Confirm Prompt */}
        <div style={{ marginTop: 50, opacity: promptOpacity, textAlign: "center" }}>
          <div style={{ display: "inline-block", backgroundColor: theme.colors.terminal, padding: "24px 48px", borderRadius: 20, border: `3px solid ${theme.colors.accentYellow}` }}>
            <span style={{ fontSize: 36, color: theme.colors.accentYellow, fontFamily: theme.fonts.mono }}>
              Continue? (y/N)
            </span>
          </div>
        </div>

        {/* Bottom text */}
        <div style={{ position: "absolute", bottom: 120, left: 50, right: 50, textAlign: "center", opacity: bottomOpacity }}>
          <span style={{ fontSize: 36, color: theme.colors.textMuted, fontFamily: theme.fonts.sans }}>
            No more surprises ✓
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ============ SCENE 4: CONFLICT RESOLUTION ============
// EXACT VOICE TIMING (relative to scene start at 39.30s):
//   someone_else: 0s (39.30 - 39.30)
//   catches_the_conflict: 2.35s (41.65 - 39.30)
//   both_versions: 4.12s (43.42 - 39.30)
//   merge_them: 5.35s (44.65 - 39.30)
//   like_git: 7.49s (46.79 - 39.30)
//   obsessed: 10.14s (49.44 - 39.30)
const TikTokConflictScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleProgress = spring({ frame, fps, config: smoothConfig });  // "someone else" at 0s
  const alertProgress = spring({ frame: frame - fps * 2.35, fps, config: bouncyConfig }); // "catches the conflict" 2.35s

  // Boxes appear at EXACT voice timing
  const boxes = [
    { icon: "📄", label: "BASE", desc: "Original", color: theme.colors.textMuted, delay: 4.12 },        // "both versions" 4.12s
    { icon: "☁️", label: "REMOTE", desc: "Cloud version", color: theme.colors.accentPurple, delay: 4.8 },
    { icon: "💻", label: "LOCAL", desc: "Your version", color: theme.colors.accentGreen, delay: 5.35 }, // "merge them" 5.35s
  ];

  const bottomOpacity = interpolate(frame, [fps * 7.49, fps * 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); // "like git" 7.49s

  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.background }}>
      <div style={{ padding: 50, height: "100%" }}>
        {/* Title */}
        <div style={{ textAlign: "center", marginTop: 80, opacity: titleProgress }}>
          <span style={{ fontSize: 60, fontWeight: 800, color: theme.colors.text, fontFamily: theme.fonts.sans }}>
            Conflict Detection
          </span>
        </div>

        {/* Alert */}
        <div style={{ marginTop: 60, transform: `scale(${alertProgress})`, opacity: alertProgress }}>
          <div style={{ backgroundColor: `${theme.colors.accentRed}20`, borderRadius: 28, padding: "36px 44px", border: `4px solid ${theme.colors.accentRed}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 24 }}>
            <span style={{ fontSize: 64 }}>🔥</span>
            <span style={{ fontSize: 44, color: theme.colors.accentRed, fontWeight: 800, fontFamily: theme.fonts.sans }}>
              CONFLICT!
            </span>
          </div>
        </div>

        {/* Three-way merge boxes */}
        <div style={{ marginTop: 60, display: "flex", flexDirection: "column", gap: 24 }}>
          {boxes.map((box, index) => {
            const boxProgress = spring({ frame: frame - box.delay * fps, fps, config: smoothConfig });

            return (
              <div
                key={index}
                style={{
                  opacity: boxProgress,
                  transform: `translateX(${interpolate(boxProgress, [0, 1], [30, 0])}px)`,
                  backgroundColor: theme.colors.backgroundLight,
                  borderRadius: 24,
                  padding: "28px 36px",
                  border: `4px solid ${box.color}`,
                  display: "flex",
                  alignItems: "center",
                  gap: 28,
                }}
              >
                <span style={{ fontSize: 52 }}>{box.icon}</span>
                <div>
                  <span style={{ fontSize: 36, color: box.color, fontFamily: theme.fonts.mono, fontWeight: 700 }}>
                    {box.label}
                  </span>
                  <span style={{ fontSize: 28, color: theme.colors.textMuted, fontFamily: theme.fonts.sans, marginLeft: 16 }}>
                    {box.desc}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom text */}
        <div style={{ position: "absolute", bottom: 120, left: 50, right: 50, textAlign: "center", opacity: bottomOpacity }}>
          <span style={{ fontSize: 36, color: theme.colors.accent, fontFamily: theme.fonts.sans, fontWeight: 600 }}>
            Git-style merge for secrets
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ============ SCENE 5: CTA ============
// EXACT VOICE TIMING (relative to scene start at 50.34s):
//   Link_in_bio: 0s (50.34 - 50.34)
// Scene is only 1.61s - everything instant!
const TikTokCTAScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Everything appears INSTANTLY for the 1.6s CTA
  const mainProgress = spring({ frame, fps, config: { ...bouncyConfig, damping: 15 } });
  const installOpacity = interpolate(frame, [0, fps * 0.2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const installScale = spring({ frame, fps, config: smoothConfig });
  const featuresOpacity = interpolate(frame, [fps * 0.3, fps * 0.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.background }}>
      {/* Gradient */}
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 50% 40%, rgba(88, 166, 255, 0.18) 0%, transparent 60%)` }} />

      <div style={{ padding: 50, height: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
        {/* Main text */}
        <div style={{ marginTop: 120, textAlign: "center", transform: `scale(${mainProgress})` }}>
          <span style={{ fontSize: 64, fontWeight: 800, color: theme.colors.text, fontFamily: theme.fonts.sans, display: "block", marginBottom: 20 }}>
            Stop the chaos
          </span>
          <span style={{ fontSize: 56, fontWeight: 700, color: theme.colors.accent, fontFamily: theme.fonts.sans }}>
            Try Envister
          </span>
        </div>

        {/* Install command - BIG */}
        <div style={{ marginTop: 80, width: "100%", opacity: installOpacity, transform: `scale(${installScale})` }}>
          <div style={{ backgroundColor: theme.colors.terminal, padding: "36px 44px", borderRadius: 28, border: `4px solid ${theme.colors.accent}`, boxShadow: `0 0 60px ${theme.colors.accent}44`, textAlign: "center" }}>
            <span style={{ fontSize: 40, fontFamily: theme.fonts.mono, color: theme.colors.accentGreen }}>$ </span>
            <span style={{ fontSize: 40, fontFamily: theme.fonts.mono, color: theme.colors.text }}>npm i -g envister</span>
          </div>
        </div>

        {/* Features */}
        <div style={{ marginTop: 60, opacity: featuresOpacity, display: "flex", flexDirection: "column", gap: 20, alignItems: "center" }}>
          {["GCP + AWS support", "Change detection", "Conflict resolution"].map((feature, index) => (
            <div key={index} style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <span style={{ fontSize: 32, color: theme.colors.accentGreen }}>✓</span>
              <span style={{ fontSize: 32, color: theme.colors.text, fontFamily: theme.fonts.sans }}>
                {feature}
              </span>
            </div>
          ))}
        </div>

        {/* Logo */}
        <div style={{ position: "absolute", bottom: 140, display: "flex", alignItems: "center", gap: 20, opacity: featuresOpacity }}>
          <span style={{ fontSize: 64 }}>🔐</span>
          <span style={{ fontSize: 52, fontWeight: 800, fontFamily: theme.fonts.sans, color: theme.colors.text }}>
            envister
          </span>
        </div>

        {/* GitHub */}
        <div style={{ position: "absolute", bottom: 70, opacity: featuresOpacity }}>
          <span style={{ fontSize: 26, color: theme.colors.textMuted, fontFamily: theme.fonts.mono }}>
            github.com/matipojo/envister
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ============ MAIN TIKTOK COMPOSITION ============
export const TikTokPromo: React.FC = () => {
  const { fps } = useVideoConfig();

  // Scene durations - FROM ELEVENLABS WORD TIMESTAMPS
  // Total: 51.95s
  //
  // Scene boundaries (from voice timing):
  // Scene 1: 0 - 19.82s (ends at "Envister")
  // Scene 2: 19.82 - 31.57s (ends at "BEST part")  
  // Scene 3: 31.57 - 39.30s (ends at "someone else")
  // Scene 4: 39.30 - 50.34s (ends at "Link in bio")
  // Scene 5: 50.34 - 51.95s
  //
  const problemDuration = Math.round(19.82 * fps);   // 0 - 19.82s
  const solutionDuration = Math.round(11.75 * fps);  // 19.82 - 31.57s
  const diffDuration = Math.round(7.73 * fps);       // 31.57 - 39.30s
  const conflictDuration = Math.round(11.04 * fps);  // 39.30 - 50.34s
  const ctaDuration = Math.round(1.61 * fps);        // 50.34 - 51.95s

  // Calculate scene start times
  const scene2Start = problemDuration;
  const scene3Start = scene2Start + solutionDuration;
  const scene4Start = scene3Start + diffDuration;
  const scene5Start = scene4Start + conflictDuration;

  return (
    <AbsoluteFill>
      {/* 🎙️ VOICEOVER - One smooth continuous track */}
      <Audio src={staticFile("voiceover-tiktok.mp3")} volume={1} />
      
      {/* Optional: Background music at low volume */}
      {/* <Audio src={staticFile("background-music.mp3")} volume={0.15} /> */}

      {/* VISUALS */}
      <Sequence durationInFrames={problemDuration} premountFor={fps}>
        <TikTokProblemScene />
      </Sequence>
      <Sequence from={scene2Start} durationInFrames={solutionDuration} premountFor={fps}>
        <TikTokSolutionScene />
      </Sequence>
      <Sequence from={scene3Start} durationInFrames={diffDuration} premountFor={fps}>
        <TikTokDiffScene />
      </Sequence>
      <Sequence from={scene4Start} durationInFrames={conflictDuration} premountFor={fps}>
        <TikTokConflictScene />
      </Sequence>
      <Sequence from={scene5Start} durationInFrames={ctaDuration} premountFor={fps}>
        <TikTokCTAScene />
      </Sequence>
    </AbsoluteFill>
  );
};
