import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";

import { Scene1Problem } from "./scenes/Scene1Problem";
import { Scene2PainPoints } from "./scenes/Scene2PainPoints";
import { Scene3Solution } from "./scenes/Scene3Solution";
import { Scene4Features } from "./scenes/Scene4Features";
import { Scene5CTA } from "./scenes/Scene5CTA";

export const EnvisterPromo: React.FC = () => {
  const { fps } = useVideoConfig();

  // Scene durations in seconds
  const scene1Duration = 15 * fps;  // Problem - 15s (big opening)
  const scene2Duration = 7 * fps;   // Pain points - 7s  
  const scene3Duration = 12 * fps;  // Solution intro - 12s
  const scene4Duration = 25 * fps;  // Features - 25s
  const scene5Duration = 10 * fps;  // CTA - 10s

  const transitionDuration = Math.round(0.5 * fps); // 0.5s transitions

  return (
    <AbsoluteFill>
      <TransitionSeries>
        {/* Scene 1: The Problem */}
        <TransitionSeries.Sequence durationInFrames={scene1Duration}>
          <Scene1Problem />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: transitionDuration })}
        />

        {/* Scene 2: Pain Points */}
        <TransitionSeries.Sequence durationInFrames={scene2Duration}>
          <Scene2PainPoints />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: transitionDuration })}
        />

        {/* Scene 3: Enter Envister */}
        <TransitionSeries.Sequence durationInFrames={scene3Duration}>
          <Scene3Solution />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: transitionDuration })}
        />

        {/* Scene 4: Features */}
        <TransitionSeries.Sequence durationInFrames={scene4Duration}>
          <Scene4Features />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: transitionDuration })}
        />

        {/* Scene 5: CTA */}
        <TransitionSeries.Sequence durationInFrames={scene5Duration}>
          <Scene5CTA />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
