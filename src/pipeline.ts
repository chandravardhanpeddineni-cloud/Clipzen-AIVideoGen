import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {parseFile} from 'music-metadata';
import {samplePlan} from './sample';
import type {Caption, Plan, TimedScene} from './types';
import {generatePlan} from './planning/gemini';
export {generatePlan} from './planning/gemini';

const run = promisify(execFile);
export const FPS = 30;
type Alignment = {characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[]};

function captionsFor(text: string, duration: number, alignment?: Alignment): Caption[] {
  const matches = [...text.matchAll(/\S+/g)];
  const captions: Caption[] = [];
  for (let i = 0; i < matches.length; i += 6) {
    const group = matches.slice(i, i + 6);
    const first = group[0].index!;
    const last = group[group.length - 1];
    const end = last.index! + last[0].length;
    const startTime = alignment?.character_start_times_seconds[first] ?? duration * first / text.length;
    const endTime = alignment?.character_end_times_seconds[end - 1] ?? duration * end / text.length;
    captions.push({text: text.slice(first, end), start: startTime, end: Math.max(startTime + 0.05, endTime)});
  }
  return captions;
}

export async function prepareVideo(options: {demo: boolean; topic: string; voice: 'test' | 'viraj' | 'monica'; plan?: Plan}): Promise<{title: string; scenes: TimedScene[]}> {
  const plan = options.plan ?? (options.demo ? samplePlan : await generatePlan(options.topic));
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = options.voice === 'test' ? (process.env.ELEVENLABS_TEST_VOICE_ID || 'TX3LPaxmHKxFdv7VOQHJ')
    : options.voice === 'viraj' ? process.env.ELEVENLABS_VIRAJ_VOICE_ID : process.env.ELEVENLABS_MONICA_VOICE_ID;
  if (!options.demo && (!apiKey || !voiceId)) throw new Error(`Set ELEVENLABS_API_KEY and the ${options.voice.toUpperCase()} voice ID in .env.local.`);
  const runId = Date.now().toString();
  const directory = resolve('public/generated', runId);
  await mkdir(directory, {recursive: true});
  const scenes: TimedScene[] = [];
  for (const [index, scene] of plan.scenes.entries()) {
    console.log(`Preparing narration ${index + 1}/${plan.scenes.length}…`);
    const extension = options.demo ? 'm4a' : 'mp3';
    const filename = `scene-${index}.${extension}`;
    const path = resolve(directory, filename);
    let alignment: Alignment | undefined;
    if (options.demo) {
      if (process.platform !== 'darwin') throw new Error('The offline demo uses macOS say. Use the live pipeline on other systems.');
      await run('/usr/bin/say', ['-v', ' Samantha'.trim(), '-r', '165', '--file-format=m4af', '--data-format=aac', '-o', path, scene.narration]);
    } else {
      const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId!)}/with-timestamps`, {
        method: 'POST', signal: AbortSignal.timeout(90000), headers: {'Content-Type': 'application/json', 'xi-api-key': apiKey!},
        body: JSON.stringify({text: scene.narration, model_id: 'eleven_multilingual_v2'}),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as {detail?: {status?: string; message?: string} | string} | null;
        const detail = body?.detail;
        const message = typeof detail === 'string' ? detail : [detail?.status, detail?.message].filter(Boolean).join(': ');
        const safeMessage = message?.replaceAll(apiKey!, '[redacted]').slice(0, 400);
        throw new Error(`ElevenLabs request failed (HTTP ${response.status})${safeMessage ? `: ${safeMessage}` : '.'}`);
      }
      const data = await response.json() as {audio_base64: string; alignment?: Alignment};
      if (!data.audio_base64) throw new Error('ElevenLabs returned no audio.');
      await writeFile(path, Buffer.from(data.audio_base64, 'base64'));
      alignment = data.alignment;
    }
    const metadata = await parseFile(path);
    const duration = metadata.format.duration;
    if (!duration || !Number.isFinite(duration)) throw new Error('Could not determine narration duration.');
    scenes.push({...scene, audio: `generated/${runId}/${filename}`, durationInFrames: Math.ceil((duration + 0.45) * FPS), captions: captionsFor(scene.narration, duration, alignment)});
  }
  return {title: plan.title, scenes};
}
