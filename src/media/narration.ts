import {randomUUID} from 'node:crypto';
import {mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {parseBuffer} from 'music-metadata';
import type {Project} from '../projects/types';
import type {Plan, TimedScene} from '../types';
import type {CaptionEntry, CaptionTrack, Voiceover} from '../workflow/types';
import {appVoiceId} from './voice-config';

export const dataRoot = () => resolve(process.env.CLIPZEN_DATA_DIR || '.data');
export const audioRoot = () => join(dataRoot(), 'media', 'audio');
export const videoPath = (id: string) => join(dataRoot(), 'media', 'videos', id + '.mp4');
type Alignment = {character_start_times_seconds: number[]; character_end_times_seconds: number[]};

export class NarrationProviderError extends Error {
  constructor(public code: string, message: string) {super(message);}
}

export function captionEntries(text: string, duration: number, offset: number, alignment?: Alignment): CaptionEntry[] {
  const words = [...text.matchAll(/\S+/g)];
  const entries: CaptionEntry[] = [];
  for (let i = 0; i < words.length; i += 6) {
    const group = words.slice(i, i + 6);
    const first = group[0].index!;
    const last = group[group.length - 1];
    const end = last.index! + last[0].length;
    const startMs = Math.round(1000 * (alignment?.character_start_times_seconds[first] ?? duration * first / text.length));
    const endMs = Math.min(Math.round(duration * 1000), Math.round(1000 * (alignment?.character_end_times_seconds[end - 1] ?? duration * end / text.length)));
    entries.push({id: 'capentry_' + randomUUID(), startMs: offset + startMs, endMs: offset + Math.max(startMs + 1, endMs), text: text.slice(first, end)});
  }
  return entries;
}
export async function generateNarration(project: Project, versionId: string, plan: Plan): Promise<{voice: Voiceover; track: CaptionTrack}> {
  const key = process.env.ELEVENLABS_API_KEY;
  const voiceId = appVoiceId(project.voiceKey);
  if (!key) throw new Error('Narration provider is not configured.');
  const id = 'vox_' + randomUUID(), trackId = 'cap_' + randomUUID();
  await mkdir(join(audioRoot(), id), {recursive: true});
  const scenes: TimedScene[] = [], entries: CaptionEntry[] = [];
  let offset = 0;
  for (const [index, scene] of plan.scenes.entries()) {
    const response = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(voiceId) + '/with-timestamps', {
      method: 'POST', signal: AbortSignal.timeout(90000), headers: {'Content-Type': 'application/json', 'xi-api-key': key},
      body: JSON.stringify({text: scene.narration, model_id: 'eleven_multilingual_v2'}),
    });
    if (!response.ok) {
      let providerStatus = '';
      try {
        const data = await response.json() as {detail?: {status?: string; message?: string}};
        providerStatus = (data.detail?.status ?? '') + ' ' + (data.detail?.message ?? '');
      } catch {}
      if (response.status === 402 && /free users cannot use library voices via the api/i.test(providerStatus))
        throw new NarrationProviderError('ELEVENLABS_VOICE_TIER_REQUIRED', 'Your current ElevenLabs plan cannot use this library voice through the API. Upgrade the plan or choose a premade voice for API generation.');
      if (response.status === 402) throw new NarrationProviderError('ELEVENLABS_PAYMENT_REQUIRED', 'ElevenLabs declined this request with HTTP 402. Check the plan or payment requirements for this voice.');
      if (response.status === 401) throw new NarrationProviderError('ELEVENLABS_UNAUTHORIZED', 'ElevenLabs rejected the API key. Check its access and try again.');
      if (response.status === 403) throw new NarrationProviderError('ELEVENLABS_FORBIDDEN', 'The ElevenLabs API key cannot use this voice. Check its voice permissions.');
      if (response.status === 429) throw new NarrationProviderError('ELEVENLABS_RATE_LIMITED', 'ElevenLabs is rate limiting narration. Wait a little, then retry.');
      throw new NarrationProviderError('ELEVENLABS_UNAVAILABLE', `ElevenLabs narration failed (HTTP ${response.status}). Try again later.`);
    }
    const data = await response.json() as {audio_base64: string; alignment?: Alignment};
    if (!data.audio_base64) throw new Error('Narration audio is missing.');
    const buffer = Buffer.from(data.audio_base64, 'base64');
    const duration = (await parseBuffer(buffer, 'audio/mpeg')).format.duration;
    if (!duration || !Number.isFinite(duration)) throw new Error('Narration duration is unavailable.');
    const audio = id + '/scene-' + index + '.mp3';
    await writeFile(join(audioRoot(), audio), buffer);
    const local = captionEntries(scene.narration, duration, 0, data.alignment);
    entries.push(...local.map(c => ({...c, startMs: c.startMs + offset, endMs: c.endMs + offset})));
    const durationInFrames = Math.ceil((duration + .3) * 30);
    scenes.push({...scene, audio, durationInFrames, captions: local.map(c => ({text: c.text, start: c.startMs / 1000, end: c.endMs / 1000}))});
    offset += Math.round(durationInFrames / 30 * 1000);
  }
  const now = new Date().toISOString();
  return {voice: {id, projectId: project.id, versionId, voiceKey: project.voiceKey, durationMs: offset, scenes, trackId, createdAt: now},
    track: {id: trackId, projectId: project.id, voiceoverId: id, revision: 1, entries, edited: false, createdAt: now}};
}
export function renderScenes(voice: Voiceover, track: CaptionTrack): TimedScene[] {
  let offset = 0;
  return voice.scenes.map(scene => {
    const end = offset + Math.round(scene.durationInFrames / 30 * 1000);
    const captions = track.entries.filter(c => c.startMs < end && c.endMs > offset).map(c => ({
      text: c.text, start: Math.max(0, c.startMs - offset) / 1000, end: Math.min(end - offset, c.endMs - offset) / 1000,
    }));
    offset = end;
    return {...scene, captions};
  });
}
export function exportCaptions(entries: CaptionEntry[], format: 'srt' | 'vtt') {
  function timestamp(ms: number) {
    const hours = Math.floor(ms / 3600000), minutes = Math.floor(ms / 60000) % 60, seconds = Math.floor(ms / 1000) % 60;
    return [hours, minutes, seconds].map(n => String(n).padStart(2, '0')).join(':') + (format === 'srt' ? ',' : '.') + String(ms % 1000).padStart(3, '0');
  }
  return (format === 'vtt' ? 'WEBVTT\n\n' : '') + entries.map((c, i) =>
    (format === 'srt' ? String(i + 1) + '\n' : '') + timestamp(c.startMs) + ' --> ' + timestamp(c.endMs) + '\n' + c.text.replace(/[\r\n]+/g, ' ')).join('\n\n') + '\n';
}
