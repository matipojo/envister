/**
 * ElevenLabs Voiceover Generator Template
 * 
 * Generates voiceover audio AND extracts word-level timestamps
 * for precise animation synchronization.
 * 
 * Usage:
 *   export ELEVENLABS_API_KEY=your_key
 *   npx ts-node generate-voiceover.ts
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;

// Your script - use line breaks for natural pauses
const SCRIPT = `
Your script goes here.

Add line breaks for natural pauses between sentences.

This helps the voice sound more natural.
`.trim();

// Key phrases to track for animation sync
const KEY_PHRASES = [
  'Your script',
  'line breaks',
  'natural pauses',
];

interface TimestampResponse {
  audio_base64: string;
  alignment: {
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

  // Voice IDs - find more at https://elevenlabs.io/voice-library
  const voiceId = 'nPczCjzI2devNBz1zQrb'; // Brian - clear American male
  
  console.log('🎙️ Generating voiceover with timestamps...\n');

  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': ELEVENLABS_API_KEY,
        },
        body: JSON.stringify({
          text: SCRIPT,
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
    
    // Save audio
    const audioBuffer = Buffer.from(data.audio_base64, 'base64');
    const outputPath = path.join(__dirname, 'voiceover.mp3');
    fs.writeFileSync(outputPath, audioBuffer);
    console.log(`✅ Audio saved: ${outputPath}\n`);

    // Build words from characters
    const { characters, character_start_times_seconds } = data.alignment;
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
    if (currentWord) {
      words.push({ 
        word: currentWord, 
        start: wordStart, 
        end: character_start_times_seconds[characters.length - 1] 
      });
    }

    // Output key phrase timings
    console.log('📊 KEY PHRASE TIMINGS:\n');
    console.log('const VOICE_TIMING = {');
    
    for (const phrase of KEY_PHRASES) {
      const phraseWords = phrase.toLowerCase().split(' ');
      const firstWord = phraseWords[0];
      
      for (let i = 0; i < words.length; i++) {
        if (words[i].word.toLowerCase().includes(firstWord)) {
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
    
    // Save full word list
    const timingsPath = path.join(__dirname, 'word-timings.json');
    fs.writeFileSync(timingsPath, JSON.stringify(words, null, 2));
    console.log(`\n📄 Full word timings: ${timingsPath}`);
    
    // Summary
    const totalDuration = words[words.length - 1].end;
    console.log(`\n⏱️ Total duration: ${totalDuration.toFixed(2)}s`);
    console.log(`   In frames (30fps): ${Math.ceil(totalDuration * 30)}`);
    
  } catch (error) {
    console.error('❌ Failed:', error);
    process.exit(1);
  }
}

generateVoiceover();
