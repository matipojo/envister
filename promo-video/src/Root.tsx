import { Composition, Folder } from "remotion";
import { EnvisterPromo } from "./EnvisterPromo";
import { Scene1Problem } from "./scenes/Scene1Problem";
import { Scene2PainPoints } from "./scenes/Scene2PainPoints";
import { Scene3Solution } from "./scenes/Scene3Solution";
import { Scene4Features } from "./scenes/Scene4Features";
import { Scene5CTA } from "./scenes/Scene5CTA";
import { TikTokPromo } from "./scenes/TikTokPromo";

const FPS = 30;

// Scene durations in frames (YouTube version)
const SCENE_DURATIONS = {
  problem: 15 * FPS,      // Big, clear opening - 15s
  painPoints: 7 * FPS,    // Pain points list - 7s
  solution: 12 * FPS,     // Envister intro - 12s
  features: 25 * FPS,     // Features showcase - 25s
  cta: 10 * FPS,          // Call to action - 10s
};

// TikTok scene durations - FROM ELEVENLABS WORD TIMESTAMPS
// Total audio duration: 51.95s (1559 frames @ 30fps)
const TIKTOK_SCENE_DURATIONS = {
  problem: Math.round(19.82 * FPS),   // 0 - 19.82s
  solution: Math.round(11.75 * FPS),  // 19.82 - 31.57s  
  diff: Math.round(7.73 * FPS),       // 31.57 - 39.30s
  conflict: Math.round(11.04 * FPS),  // 39.30 - 50.34s
  cta: Math.round(1.61 * FPS),        // 50.34 - 51.95s
};

const TRANSITION_DURATION = Math.round(0.5 * FPS);
const NUM_TRANSITIONS = 4;

// Total duration = sum of scenes - overlapping transitions
const TOTAL_DURATION =
  Object.values(SCENE_DURATIONS).reduce((a, b) => a + b, 0) -
  NUM_TRANSITIONS * TRANSITION_DURATION;

// TikTok durations - synced with voiceover (52s)
const TIKTOK_DURATION = 1559; // 51.95s from ElevenLabs (1559 frames @ 30fps)

export const RemotionRoot = () => {
  return (
    <>
      {/* Main Promo Video - Landscape */}
      <Composition
        id="EnvisterPromo"
        component={EnvisterPromo}
        durationInFrames={TOTAL_DURATION}
        fps={FPS}
        width={1920}
        height={1080}
      />

      {/* TikTok / Reels / Shorts - Vertical */}
      <Composition
        id="TikTokPromo"
        component={TikTokPromo}
        durationInFrames={TIKTOK_DURATION}
        fps={FPS}
        width={1080}
        height={1920}
      />

      {/* Individual Scenes for Preview */}
      <Folder name="Scenes">
        <Composition
          id="Scene1-Problem"
          component={Scene1Problem}
          durationInFrames={SCENE_DURATIONS.problem}
          fps={FPS}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene2-PainPoints"
          component={Scene2PainPoints}
          durationInFrames={SCENE_DURATIONS.painPoints}
          fps={FPS}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene3-Solution"
          component={Scene3Solution}
          durationInFrames={SCENE_DURATIONS.solution}
          fps={FPS}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene4-Features"
          component={Scene4Features}
          durationInFrames={SCENE_DURATIONS.features}
          fps={FPS}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene5-CTA"
          component={Scene5CTA}
          durationInFrames={SCENE_DURATIONS.cta}
          fps={FPS}
          width={1920}
          height={1080}
        />
      </Folder>
    </>
  );
};
