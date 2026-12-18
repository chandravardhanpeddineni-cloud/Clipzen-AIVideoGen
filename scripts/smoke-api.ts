// Requires a production build. All data and provider settings are isolated.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {approveVersion, createProject, enqueuePlanning, getProject, runPlanningJob, transaction} from '../src/projects/store';
import {videoPath} from '../src/media/narration';
import type {Plan} from '../src/types';

const directory = await mkdtemp(join(tmpdir(), 'clipzen-api-smoke-'));
process.env.CLIPZEN_DATA_DIR = directory;
process.env.CLIPZEN_STORE = 'file';
const probe = createServer();
probe.listen(0, '127.0.0.1');
await once(probe, 'listening');
const address = probe.address();
assert.ok(address && typeof address !== 'string');
const port = address.port;
await new Promise<void>(done => probe.close(() => done()));
let server: ReturnType<typeof spawn> | undefined;
try {
  const draft = await createProject({topic: 'How rain forms', requestKey: 'smoke'});
  const planning = await enqueuePlanning(draft.id, {expectedRevision: 1, requestKey: 'plan'});
  const scene = {title: 'Rain', narration: 'Rain falls.', visual: 'flow' as const, labels: ['Cloud', 'Rain']};
  const plan: Plan = {title: 'Rain', scenes: [scene, scene, scene, scene]};
  await runPlanningJob(planning.jobId, async () => plan);
  const project = await getProject(draft.id);
  assert.ok(project.currentVersionId);
  await approveVersion(project.id, project.currentVersionId, project.revision);
  const voice = {id: 'vox_smoke', projectId: project.id, versionId: project.currentVersionId, voiceKey: project.voiceKey,
    durationMs: 1000, trackId: 'cap_smoke', createdAt: new Date().toISOString(),
    scenes: [{...scene, audio: 'vox_smoke/scene-0.mp3', durationInFrames: 30, captions: [{text: 'Rain falls.', start: 0, end: .8}]}]};
  const track = {id: 'cap_smoke', projectId: project.id, voiceoverId: voice.id, revision: 1, edited: false,
    createdAt: new Date().toISOString(), entries: [{id: 'entry', startMs: 0, endMs: 800, text: 'Rain falls.'}]};
  const video = {id: 'vid_smoke', projectId: project.id, versionId: project.currentVersionId, voiceoverId: voice.id,
    trackId: track.id, captionRevision: 1, durationMs: 1000, width: 1080, height: 1920, fps: 30,
    file: 'vid_smoke.mp4', createdAt: new Date().toISOString()};
  await transaction(store => {
    (store.voiceovers ??= []).push(voice); (store.tracks ??= []).push(track); (store.videos ??= []).push(video);
    const current = store.projects.find(p => p.id === project.id)!;
    Object.assign(current, {status: 'completed', latestReadyVideoId: video.id});
    return {result: null, changed: true};
  });
  await mkdir(join(directory, 'media', 'videos'), {recursive: true});
  await writeFile(videoPath(video.id), Buffer.from('0123456789'));
  server = spawn(process.execPath, [resolve('node_modules/next/dist/bin/next'), 'start', '--port', String(port)], {
    env: {...process.env, CLIPZEN_STORE: 'file', CLIPZEN_DISABLE_SCHEDULER: '1', GEMINI_API_KEY: '', ELEVENLABS_API_KEY: '',
      INSTAGRAM_ACCOUNT_ID: 'test-account', INSTAGRAM_ACCESS_TOKEN: 'test-only',
      INSTAGRAM_GRAPH_VERSION: 'v99.0', CLIPZEN_PUBLIC_BASE_URL: 'https://example.test'},
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout?.resume(); server.stderr?.resume();
  const base = 'http://127.0.0.1:' + port;
  for (let i = 0; i < 100; i++) {
    try {if ((await fetch(base + '/api/preferences')).ok) break;} catch {}
    await new Promise(done => setTimeout(done, 200));
  }
  for (const path of ['/dashboard', '/projects/new', '/projects/' + project.id + '/review',
    '/projects/' + project.id + '/preview', '/projects/' + project.id + '/publish', '/settings', '/settings/activity']) {
    assert.equal((await fetch(base + path)).status, 200, path);
  }
  const range = await fetch(base + '/api/videos/' + video.id + '/media', {headers: {Range: 'bytes=2-5'}});
  assert.equal(range.status, 206); assert.equal(await range.text(), '2345');
  const captions = await fetch(base + '/api/captions/' + track.id + '/export?format=vtt');
  assert.match(await captions.text(), /^WEBVTT/);
  const saved = await fetch(base + '/api/projects/' + project.id + '/captions', {method: 'PUT', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({trackId: track.id, expectedRevision: 1, entries: [{...track.entries[0], text: 'Rain descends.'}]})});
  assert.equal(saved.status, 200); assert.equal((await saved.json()).revision, 2);
  const scheduled = await fetch(base + '/api/publish-jobs', {method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({videoId: video.id, caption: 'Test', confirmed: true, requestKey: 'schedule',
      scheduledAt: new Date(Date.now() + 3600000).toISOString(), timezone: 'UTC'})});
  assert.equal(scheduled.status, 202);
  const job = await scheduled.json();
  const cancelled = await fetch(base + '/api/publish-jobs/' + job.id + '/cancel', {method: 'POST'});
  assert.equal((await cancelled.json()).status, 'cancelled');
  console.log('Offline production API and page smoke test passed.');
} finally {
  if (server && server.exitCode === null) {server.kill(); await once(server, 'exit');}
  await rm(directory, {recursive: true, force: true});
}
