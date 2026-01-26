/**
 * ElevenLabs Voiceover Generator - WITH WORD TIMESTAMPS
 * 
 * Generates voiceover AND outputs exact word timing for animation sync
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;

const TIKTOK_SCRIPT = `
Okay so you know when you're sharing dot env files through Slack and it's like... total chaos?
Alice sends hers, Bob sends his, and you're just sitting there like "wait which one do I use?" 
And THEN your app crashes because of a missing environment variable. We've all been there right?
So I found this tool called Envister and it literally solves everything.
You just run one command and it pulls your secrets straight from the cloud. Like AWS, GCP, whatever you use.
And the BEST part? Before you push any changes, it shows you exactly what's different. New stuff, deleted stuff, everything.
And if someone else changed something? It catches the conflict and shows you both versions so you can merge them properly.
Honestly it's like git but for your environment variables and I'm obsessed.
Link in bio if you want to try it!
`.trim();

// Key phrases to track for animation sync
const KEY_PHRASES = [
  'sharing dot env',
  'Alice sends',
  'Bob sends',
  'which one',
  'app crashes',
  'missing environment',
  'been there',
  'Envister',
  'one command',
  'from the cloud',
  'AWS',
  'BEST part',
  'what\'s different',
  'New stuff',
  'deleted stuff',
  'someone else',
  'catches the conflict',
  'both versions',
  'merge them',
  'like git',
  'obsessed',
  'Link in bio',
];

interface TimestampResponse {
  audio_base64: string;
  alignment: {
    characters: string[];
    character_start_times_seconds: number[];
    character_end_times_seconds: number[];
  };
  normalized_alignment: {
    characters: string[];
    character_start_times_seconds: number[];
    character_end_times_seconds: number[];
  };
}

async function generateVoiceover() {
  if (!ELEVENLABS_API_KEY) {
    console.error('❌ ELEVENLABS_API_KEY not set');
    console.log('\nRun: export ELEVENLABS_API_KEY=your_key');
    process.exit(1);
  }

  const voiceId = 'nPczCjzI2devNBz1zQrb'; // Brian
  
  console.log('🎙️ Generating voiceover WITH timestamps...\n');

  try {
    // Use /with-timestamps endpoint
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': ELEVENLABS_API_KEY,
        },
        body: JSON.stringify({
          text: TIKTOK_SCRIPT,
          model_id: 'eleven_turbo_v2_5',
          voice_settings: {
            stability: 0.4,
            similarity_boost: 0.75,
            style: 0.3,
            use_speaker_boost: true,
          },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API error: ${response.status} - ${error}`);
    }

    const data: TimestampResponse = await response.json();
    
    // Save audio (base64 to file)
    const audioBuffer = Buffer.from(data.audio_base64, 'base64');
    const outputPath = path.join(__dirname, '..', 'public', 'voiceover-tiktok.mp3');
    fs.writeFileSync(outputPath, audioBuffer);
    console.log(`✅ Audio saved: ${outputPath}\n`);

    // Extract word timings from character alignment
    const { characters, character_start_times_seconds } = data.alignment;
    
    // Build words from characters
    const words: { word: string; start: number; end: number }[] = [];
    let currentWord = '';
    let wordStart = 0;
    
    for (let i = 0; i < characters.length; i++) {
      const char = characters[i];
      const startTime = character_start_times_seconds[i];
      
      if (char === ' ' || char === '\n') {
        if (currentWord) {
          words.push({ 
            word: currentWord, 
            start: wordStart, 
            end: startTime 
          });
          currentWord = '';
        }
      } else {
        if (!currentWord) {
          wordStart = startTime;
        }
        currentWord += char;
      }
    }
    // Last word
    if (currentWord) {
      words.push({ 
        word: currentWord, 
        start: wordStart, 
        end: character_start_times_seconds[characters.length - 1] 
      });
    }

    // Find key phrases timing
    console.log('📊 KEY PHRASE TIMINGS (copy to TikTokPromo.tsx):\n');
    console.log('const VOICE_TIMING = {');
    
    const fullText = words.map(w => w.word).join(' ').toLowerCase();
    
    for (const phrase of KEY_PHRASES) {
      const phraseWords = phrase.toLowerCase().split(' ');
      const firstWord = phraseWords[0];
      
      // Find this phrase in words
      for (let i = 0; i < words.length; i++) {
        if (words[i].word.toLowerCase().includes(firstWord)) {
          // Check if full phrase matches
          let matches = true;
          for (let j = 1; j < phraseWords.length && i + j < words.length; j++) {
            if (!words[i + j].word.toLowerCase().includes(phraseWords[j])) {
              matches = false;
              break;
            }
          }
          if (matches) {
            const key = phrase.replace(/[^a-zA-Z]/g, '_').replace(/__+/g, '_');
            console.log(`  ${key}: ${words[i].start.toFixed(2)},`);
            break;
          }
        }
      }
    }
    console.log('};');
    
    // Also output full word list
    const timingsPath = path.join(__dirname, '..', 'public', 'word-timings.json');
    fs.writeFileSync(timingsPath, JSON.stringify(words, null, 2));
    console.log(`\n📄 Full word timings saved: ${timingsPath}`);
    
    // Calculate total duration
    const totalDuration = words[words.length - 1].end;
    console.log(`\n⏱️ Total duration: ${totalDuration.toFixed(2)}s`);
    console.log(`   In frames (30fps): ${Math.ceil(totalDuration * 30)}`);
    
  } catch (error) {
    console.error('❌ Failed:', error);
    process.exit(1);
  }
}

generateVoiceover();
