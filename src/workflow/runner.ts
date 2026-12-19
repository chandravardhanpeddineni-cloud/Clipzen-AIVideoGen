import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {mkdir, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {transaction, find, getPlanningVersion, ProjectError} from '../projects/store';
import {revisePlan} from '../planning/gemini';
import {generateNarration, renderScenes, dataRoot, NarrationProviderError} from '../media/narration';
import {uploadVideoToR2, R2MediaError} from '../media/r2';
import type {CaptionTrack, Voiceover, Video} from './types';
import type {VideoProps} from '../types';

type Globals = typeof globalThis & {__clipzenRunning?: Map<string, AbortController>};
export type WorkflowDependencies = {generateNarration?: typeof generateNarration};
const controllers = () => ((globalThis as Globals).__clipzenRunning ??= new Map());
const workerKey = (id: string, attempt: number) => id + ':attempt:' + attempt;
export function stopWorker(id: string, attempt?: number) {
  for (const [key, controller] of controllers()) {
    if (attempt === undefined ? key.startsWith(id + ':attempt:') : key === workerKey(id, attempt)) controller.abort();
  }
}

async function render(id: string, videoId: string, props: VideoProps, signal: AbortSignal, attempt: number) {
  const directory = join(dataRoot(), 'media', 'work', id);
  await mkdir(directory, {recursive: true});
  const path = join(directory, 'attempt-' + attempt + '.json');
  await writeFile(path, JSON.stringify(props));
  try {
    await new Promise<void>((resolve, reject) => {
      const child = spawn(process.execPath, ['--import', 'tsx', 'scripts/render-project.ts', id, videoId, path, String(attempt)], {signal, stdio: ['ignore', 'pipe', 'pipe']});
      let buffer = '', last = -1, spawnError: Error | null = null;
      child.stdout.on('data', (chunk: Buffer) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n'); buffer = lines.pop() ?? '';
        for (const line of lines) {
          const match = /CLIPZEN_PROGRESS:([\d.]+)/.exec(line);
          if (!match) continue;
          const progress = Number(match[1]);
          if (progress - last < .04) continue;
          last = progress;
          void transaction(store => {
            const job = store.jobs?.find(j => j.id === id);
            if (!job || job.status !== 'running' || job.attempt !== attempt) return {result: null};
            Object.assign(job, {progress, phase: 'Rendering video', updatedAt: new Date().toISOString()});
            return {result: null, changed: true};
          }).catch(() => undefined);
        }
      });
      child.stderr.resume();
      child.on('error', error => {spawnError = error;});
      child.on('close', code => code === 0 ? resolve() : reject(spawnError ?? new Error('Render failed.')));
    });
  } finally {
    await rm(path, {force: true});
  }
}

export async function runWorkflowJob(id: string, dependencies: WorkflowDependencies = {}) {
  const claimed = await transaction(store => {
    const job = store.jobs?.find(j => j.id === id);
    if (!job || job.kind === 'plan' || job.status !== 'queued' || !job.input) return {result: null};
    const project = find(store, job.projectId);
    if (project.activeJobId !== id) return {result: null};
    Object.assign(job, {status: 'running', phase: job.kind === 'revision' ? 'Revising storyboard' : job.kind === 'narration' ? 'Generating narration' : 'Preparing video', updatedAt: new Date().toISOString()});
    return {result: {job: {...job}, project: {...project}}, changed: true};
  });
  if (!claimed) return;
  const {job, project} = claimed;
  const attempt = job.attempt;
  const input = job.input!;
  const controller = new AbortController();
  const key = workerKey(id, attempt);
  controllers().set(key, controller);
  try {
    const version = await getPlanningVersion(input.versionId);
    if (version.projectId !== project.id) throw new Error('Version mismatch.');
    if (job.kind === 'revision') {
      const plan = await revisePlan(version.plan, input.instruction!);
      await transaction(store => {
        const current = find(store, project.id), active = store.jobs?.find(j => j.id === id);
        if (!active || active.status !== 'running' || active.attempt !== attempt || current.activeJobId !== id) return {result: null};
        const now = new Date().toISOString();
        const number = Math.max(0, ...(store.versions ?? []).filter(v => v.projectId === project.id).map(v => v.versionNumber)) + 1;
        const next = {id: 'ver_' + randomUUID(), projectId: project.id, versionNumber: number, parentVersionId: version.id, instruction: input.instruction, plan, createdAt: now};
        (store.versions ??= []).push(next);
        Object.assign(active, {status: 'ready', phase: 'Revision ready', resultId: next.id, progress: 1, updatedAt: now});
        Object.assign(current, {currentVersionId: next.id, approvedVersionId: null, activeJobId: null, status: 'reviewing', revision: current.revision + 1, updatedAt: now});
        return {result: null, changed: true};
      });
      return;
    }
    let media = await transaction(store => {
      const voice = input.voiceoverId
        ? store.voiceovers?.find(v => v.id === input.voiceoverId)
        : (store.voiceovers ?? []).filter(v => v.projectId === project.id && v.versionId === version.id && v.voiceKey === project.voiceKey).at(-1);
      const track = voice ? (store.tracks ?? []).filter(t => t.voiceoverId === voice.id && (!input.trackId || (t.id === input.trackId && t.revision === input.captionRevision))).sort((a, b) => b.revision - a.revision)[0] : null;
      return {result: voice && track ? {voice, track} : null};
    });
    if (!media) {
      const generated = await (dependencies.generateNarration ?? generateNarration)(project, version.id, version.plan);
      media = await transaction(store => {
        const current = find(store, project.id), active = store.jobs?.find(j => j.id === id);
        if (!active || active.status !== 'running' || active.attempt !== attempt || current.activeJobId !== id) throw new Error('Job cancelled.');
        (store.voiceovers ??= []).push(generated.voice);
        (store.tracks ??= []).push(generated.track);
        return {result: generated, changed: true};
      });
    }
    if (job.kind === 'narration') {
      await transaction(store => {
        const current = find(store, project.id), active = store.jobs?.find(j => j.id === id);
        if (!active || active.status !== 'running' || active.attempt !== attempt || current.activeJobId !== id) return {result: null};
        const now = new Date().toISOString();
        Object.assign(active, {status: 'ready', phase: 'Narration ready', resultId: media!.voice.id, progress: 1, updatedAt: now});
        Object.assign(current, {activeJobId: null, status: 'reviewing', revision: current.revision + 1, updatedAt: now});
        return {result: null, changed: true};
      });
      return;
    }
    const videoId = 'vid_' + randomUUID();
    const props = {title: version.plan.title, scenes: renderScenes(media.voice, media.track)};
    await render(id, videoId, props, controller.signal, attempt);
    await uploadVideoToR2(videoId);
    await transaction(store => {
      const current = find(store, project.id), active = store.jobs?.find(j => j.id === id);
      if (!active || active.status !== 'running' || active.attempt !== attempt || current.activeJobId !== id) return {result: null};
      const now = new Date().toISOString();
      const video: Video = {id: videoId, projectId: project.id, versionId: version.id, voiceoverId: media!.voice.id,
        trackId: media!.track.id, captionRevision: media!.track.revision, durationMs: media!.voice.durationMs,
        width: 1080, height: 1920, fps: 30, createdAt: now, file: videoId + '.mp4'};
      (store.videos ??= []).push(video);
      Object.assign(active, {status: 'ready', phase: 'Video ready', resultId: video.id, progress: 1, updatedAt: now});
      Object.assign(current, {activeJobId: null, latestReadyVideoId: video.id, status: 'completed', durationMs: video.durationMs,
        revision: current.revision + 1, updatedAt: now});
      return {result: null, changed: true};
    });
  } catch (error) {
    await transaction(store => {
      const current = store.projects.find(p => p.id === project.id), active = store.jobs?.find(j => j.id === id);
      if (!active || active.status !== 'running' || active.attempt !== attempt) return {result: null};
      const now = new Date().toISOString();
      const providerError = error instanceof NarrationProviderError ? error : null;
      const storageError = error instanceof R2MediaError ? error : null;
      Object.assign(active, {status: 'failed', phase: 'Processing failed', updatedAt: now,
        error: {code: providerError?.code ?? (storageError ? 'R2_STORAGE_FAILED' : 'WORK_FAILED'),
          message: providerError?.message ?? storageError?.message ?? 'Processing failed. Check the provider configuration or retry.', retryable: true}});
      if (current?.activeJobId === id) Object.assign(current, {activeJobId: null, status: job.kind === 'render' ? 'failed' : 'reviewing', revision: current.revision + 1, updatedAt: now});
      return {result: null, changed: true};
    });
  } finally {controllers().delete(key);}
}
