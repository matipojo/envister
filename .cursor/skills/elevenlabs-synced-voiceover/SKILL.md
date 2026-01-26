---
name: elevenlabs-synced-voiceover
description: Generate voiceovers with ElevenLabs and get word-level timestamps for animation sync. Use when creating videos with Remotion that need precisely timed voiceovers, or when the user asks about syncing audio with animations.
---

# ElevenLabs Synced Voiceover

Generate voiceovers with **exact word timestamps** for animation synchronization.

## Key Endpoint

Use `/with-timestamps` instead of the standard TTS endpoint:

```
POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps
```

## Response Structure

```typescript
interface TimestampResponse {
  audio_base64: string;
  alignment: {
    characters: string[];
    character_start_times_seconds: number[];
    character_end_times_seconds: number[];
  };
}
```

## Quick Implementation

```typescript
const response = await fetch(
  `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps`,
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'xi-api-key': process.env.ELEVENLABS_API_KEY,
    },
    body: JSON.stringify({
      text: script,
      model_id: 'eleven_turbo_v2_5',  // Free tier compatible
      voice_settings: {
        stability: 0.4,
        similarity_boost: 0.75,
        style: 0.3,
        use_speaker_boost: true,
      },
    }),
  }
);

const data = await response.json();

// Save audio
const audioBuffer = Buffer.from(data.audio_base64, 'base64');
fs.writeFileSync('voiceover.mp3', audioBuffer);

// Extract word timings from characters
const { characters, character_start_times_seconds } = data.alignment;
```

## Building Words from Characters

```typescript
const words: { word: string; start: number; end: number }[] = [];
let currentWord = '';
let wordStart = 0;

for (let i = 0; i < characters.length; i++) {
  const char = characters[i];
  const startTime = character_start_times_seconds[i];
  
  if (char === ' ' || char === '\n') {
    if (currentWord) {
      words.push({ word: currentWord, start: wordStart, end: startTime });
      currentWord = '';
    }
  } else {
    if (!currentWord) wordStart = startTime;
    currentWord += char;
  }
}
```

## Using Timings in Remotion

```typescript
// Define key phrase timings (from ElevenLabs output)
const VOICE_TIMING = {
  intro: 1.39,
  feature_one: 6.69,
  feature_two: 13.47,
  cta: 50.34,
};

// Sync animations to voice
const MyScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Animation appears when voice says "intro"
  const introProgress = spring({
    frame: frame - fps * VOICE_TIMING.intro,
    fps,
    config: { damping: 12 },
  });

  // Animation appears when voice says "feature_one"  
  const featureOpacity = interpolate(
    frame,
    [fps * VOICE_TIMING.feature_one, fps * VOICE_TIMING.feature_one + fps * 0.5],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (/* ... */);
};
```

## Scene Boundaries

Calculate scene durations from key phrase timestamps:

```typescript
// From ElevenLabs output
const TIMINGS = {
  scene1_end: 19.82,   // When "scene 2 keyword" is spoken
  scene2_end: 31.57,
  scene3_end: 39.30,
  total: 51.95,
};

// Scene durations
const scene1Duration = Math.round(TIMINGS.scene1_end * fps);
const scene2Duration = Math.round((TIMINGS.scene2_end - TIMINGS.scene1_end) * fps);
```

## Voice Settings Guide

| Setting | Range | Effect |
|---------|-------|--------|
| stability | 0-1 | Lower = more expressive, higher = more consistent |
| similarity_boost | 0-1 | How closely to match original voice |
| style | 0-1 | Exaggeration of voice style |
| use_speaker_boost | bool | Enhances voice clarity |

**Recommended for energetic narration**: `stability: 0.4, similarity_boost: 0.75, style: 0.3`

## Models

| Model | Notes |
|-------|-------|
| `eleven_turbo_v2_5` | Fast, free tier compatible |
| `eleven_multilingual_v2` | Multiple languages |
| `eleven_monolingual_v1` | Deprecated on free tier |

## Workflow

1. Write script with natural pauses (line breaks)
2. Run generation script → get `voiceover.mp3` + word timings
3. Identify key phrases for animation triggers
4. Update scene durations to match audio length
5. Set animation delays using exact timestamps
6. Preview and fine-tune

## Common Issues

**API returns 401**: Check `ELEVENLABS_API_KEY` is set and valid

**`__dirname` not defined**: Use ES module pattern:
```typescript
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
```

**Audio/visual desync**: Ensure scene durations exactly match audio segments
