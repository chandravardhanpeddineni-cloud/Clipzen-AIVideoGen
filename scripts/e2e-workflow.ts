// Runs planning, visual edits, narration, rendering, and caption export offline.
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {mkdtemp, mkdir, rm, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {createProject, enqueuePlanning, enqueueWork, getPlanningJob, getProject, runPlanningJob, saveVisualVersion, approveVersion, workflowBundle} from '../src/projects/store';
import {audioRoot, exportCaptions, videoPath} from '../src/media/narration';
import {generatePlan} from '../src/planning/gemini';
import {runWorkflowJob} from '../src/workflow/runner';
import type {Project} from '../src/projects/types';
import type {Plan, TimedScene} from '../src/types';
import type {CaptionTrack, Voiceover} from '../src/workflow/types';

const run = promisify(execFile);
const directory = await mkdtemp(join(tmpdir(), 'clipzen-e2e-'));
let renderJobId: string | undefined;
const previous = {
  data: process.env.CLIPZEN_DATA_DIR,
  store: process.env.CLIPZEN_STORE,
  gemini: process.env.GEMINI_API_KEY,
  scheduler: process.env.CLIPZEN_DISABLE_SCHEDULER,
};
process.env.CLIPZEN_DATA_DIR = directory;
process.env.CLIPZEN_STORE = 'file';
process.env.CLIPZEN_DISABLE_SCHEDULER = '1';
process.env.GEMINI_API_KEY = 'offline-fixture';

function makeWave() {
  const rate = 16000, samples = rate / 5, buffer = Buffer.alloc(44 + samples * 2);
  buffer.write('RIFF', 0); buffer.writeUInt32LE(buffer.length - 8, 4); buffer.write('WAVE', 8);
  buffer.write('fmt ', 12); buffer.writeUInt32LE(16, 16); buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22); buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * 2, 28); buffer.writeUInt16LE(2, 32); buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36); buffer.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) buffer.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 440 * i / rate) * 1800), 44 + i * 2);
  return buffer;
}

function fixturePlan(): Plan {
  return {title: 'Water in Motion', scenes: Array.from({length: 4}, (_, index) => ({
    title: ['Water warms', 'Vapor rises', 'Clouds gather', 'Rain returns'][index],
    narration: ['Sunlight warms the lake.', 'Warm water rises as vapor.', 'Vapor cools and forms clouds.', 'Rain returns water to rivers.'][index],
    visual: 'flow' as const, role: 'explanation' as const, labels: ['Water', 'Air'],
    illustration: {objects: [
      {id: 'water', symbol: 'water' as const, label: 'Water', x: 26, y: 53, size: 28},
      {id: 'air', symbol: 'cloud' as const, label: 'Air', x: 74, y: 45, size: 28},
    ], cues: [{action: 'flow' as const, target: 'water', to: 'air', at: ['warms the lake', 'rises as vapor', 'forms clouds', 'returns water'][index]}]},
  }))};
}

async function offlineNarration(project: Project, versionId: string, plan: Plan): Promise<{voice: Voiceover; track: CaptionTrack}> {
  const id = 'vox_e2e', trackId = 'cap_e2e', now = new Date().toISOString();
  const folder = join(audioRoot(), id);
  await mkdir(folder, {recursive: true});
  const wav = makeWave(), scenes: TimedScene[] = [], entries: CaptionTrack['entries'] = [];
  for (const [index, scene] of plan.scenes.entries()) {
    const audio = id + '/scene-' + index + '.wav';
    await writeFile(join(audioRoot(), audio), wav);
    const startMs = index * 200;
    scenes.push({...scene, audio, durationInFrames: 6, captions: [{text: scene.narration, start: 0, end: .18}]});
    entries.push({id: 'entry-' + index, startMs, endMs: startMs + 180, text: scene.narration});
  }
  return {
    voice: {id, projectId: project.id, versionId, voiceKey: project.voiceKey, durationMs: 800, scenes, trackId, createdAt: now},
    track: {id: trackId, projectId: project.id, voiceoverId: id, revision: 1, entries, edited: false, createdAt: now},
  };
}

try {
  const fixture = fixturePlan();
  const draft = await createProject({topic: fixture.title, requestKey: 'e2e-project'});
  const planning = await enqueuePlanning(draft.id, {expectedRevision: draft.revision, requestKey: 'e2e-plan'});
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (!url.startsWith('https://generativelanguage.googleapis.com/')) throw new Error('Unexpected network call in offline workflow test.');
    return new Response(JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(fixture)}]}}]}),
      {status: 200, headers: {'Content-Type': 'application/json'}});
  };
  try {await runPlanningJob(planning.jobId, generatePlan);}
  finally {globalThis.fetch = originalFetch;}

  let project = await getProject(draft.id);
  assert.ok(project.currentVersionId, 'planning should save a storyboard version');
  const base = (await workflowBundle(project.id)).project.currentVersionId!;
  const edited = await saveVisualVersion(project.id, {versionId: base, expectedRevision: project.revision, sceneIndex: 0,
    illustration: {...fixture.scenes[0].illustration!, objects: fixture.scenes[0].illustration!.objects.map(object =>
      object.id === 'water' ? {...object, x: 32} : object)}});
  assert.equal(edited.plan.scenes[0].illustration?.objects[0].x, 32, 'visual edit should be saved as a version');
  project = await getProject(project.id);
  await approveVersion(project.id, project.currentVersionId, project.revision);
  project = await getProject(project.id);
  const render = await enqueueWork(project.id, 'render', {expectedRevision: project.revision, requestKey: 'e2e-render',
    work: {versionId: project.currentVersionId}});
  renderJobId = render.jobId;
  await runWorkflowJob(render.jobId, {generateNarration: offlineNarration});

  assert.equal((await getPlanningJob(render.jobId)).status, 'ready', 'render job should complete');
  const bundle = await workflowBundle(project.id);
  assert.ok(bundle.video, 'completed video should be attached to the project');
  assert.ok(bundle.voice && bundle.track, 'narration and captions should be saved');
  assert.equal(bundle.voice.scenes.length, fixture.scenes.length);
  assert.match(exportCaptions(bundle.track.entries, 'vtt'), /WEBVTT[\s\S]*Sunlight warms the lake/);
  const output = videoPath(bundle.video.id);
  assert.ok((await stat(output)).size > 1000, 'render should produce a nonempty MP4');

  const require = createRequire(import.meta.url);
  const ffmpegDir = dirname(require.resolve('@remotion/compositor-' + process.platform + '-' + process.arch + '/package.json'));
  const ffprobe = join(ffmpegDir, process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe');
  const env = {...process.env};
  if (process.platform === 'darwin') env.DYLD_LIBRARY_PATH = ffmpegDir;
  const probe = await run(ffprobe, ['-v', 'error', '-show_entries', 'stream=codec_type,width,height', '-of', 'json', output], {env});
  const streams = (JSON.parse(probe.stdout) as {streams: {codec_type: string; width?: number; height?: number}[]}).streams;
  assert.ok(streams.some(stream => stream.codec_type === 'audio'), 'render should contain narrated audio');
  assert.ok(streams.some(stream => stream.codec_type === 'video' && stream.width === 1080 && stream.height === 1920),
    'render should be a 1080 × 1920 video');
  console.log('Offline end-to-end generation passed: planning, visual edit, narration, captions, render and MP4 export.');
} finally {
  try {
    await rm(directory, {recursive: true, force: true});
    if (renderJobId) {
      const bundleDirectory = join(process.cwd(), '.remotion', 'web-' + renderJobId);
      await rm(bundleDirectory, {recursive: true, force: true});
      await assert.rejects(stat(bundleDirectory), error => (error as NodeJS.ErrnoException).code === 'ENOENT');
    }
  } finally {
    for (const [key, value] of Object.entries({CLIPZEN_DATA_DIR: previous.data, CLIPZEN_STORE: previous.store,
      GEMINI_API_KEY: previous.gemini, CLIPZEN_DISABLE_SCHEDULER: previous.scheduler})) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
}
