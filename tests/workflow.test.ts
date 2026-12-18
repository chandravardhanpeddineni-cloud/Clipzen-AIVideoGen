import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {approveVersion, cancelWork, createProject, enqueuePlanning, enqueueWork, getProject, getTrack, listVersions, restoreVersion, runPlanningJob, saveCaptions, transaction} from '../src/projects/store';
import {exportCaptions, renderScenes} from '../src/media/narration';
import {createPublishJob, cancelPublishJob, claimPublishJob, preferences, updatePreferences, beginPublication} from '../src/workflow/publishing-store';
import type {Plan} from '../src/types';

const directory = await mkdtemp(join(tmpdir(), 'clipzen-workflow-test-'));
process.env.CLIPZEN_DATA_DIR = directory;
process.env.CLIPZEN_STORE = 'file';
after(async () => {await rm(directory, {recursive: true, force: true});});
const plan: Plan = {title: 'Rain', scenes: Array.from({length: 4}, (_, i) => ({title: 'Step ' + i, narration: 'Rain falls.', visual: 'flow', labels: ['Cloud', 'Rain']}))};

test('approval, revision controls, cancellation and caption revisions', async () => {
  const draft = await createProject({topic: 'How rain forms', requestKey: 'workflow'});
  const planning = await enqueuePlanning(draft.id, {expectedRevision: 1, requestKey: 'planning'});
  await runPlanningJob(planning.jobId, async () => plan);
  let project = await getProject(draft.id);
  assert.ok(project.currentVersionId);
  const original = project.currentVersionId;
  const restored = await restoreVersion(project.id, original, project.revision);
  assert.equal(restored.versionNumber, 2);
  assert.equal((await listVersions(project.id)).length, 2);
  project = await getProject(project.id);
  await approveVersion(project.id, restored.id, project.revision);
  project = await getProject(project.id);
  const render = await enqueueWork(project.id, 'render', {expectedRevision: project.revision, requestKey: 'render', work: {versionId: restored.id}});
  assert.equal((await cancelWork(render.jobId)).status, 'cancelled');
  const voice = {id: 'vox_test', projectId: project.id, versionId: restored.id, voiceKey: 'indian-female' as const,
    durationMs: 1000, trackId: 'cap_test', createdAt: new Date().toISOString(),
    scenes: [{...plan.scenes[0], audio: 'vox_test/scene-0.mp3', durationInFrames: 30, captions: []}]};
  const track = {id: 'cap_test', projectId: project.id, voiceoverId: voice.id, revision: 1, edited: false,
    createdAt: new Date().toISOString(), entries: [{id: 'entry', startMs: 0, endMs: 800, text: 'Rain falls.'}]};
  await transaction(store => { (store.voiceovers ??= []).push(voice); (store.tracks ??= []).push(track); return {result: null, changed: true};});
  const updated = await saveCaptions(project.id, {trackId: track.id, expectedRevision: 1, entries: [{...track.entries[0], text: 'Rain descends.'}]});
  assert.equal(updated.revision, 2);
  assert.equal((await getTrack(track.id, 1)).entries[0].text, 'Rain falls.');
  assert.equal(renderScenes(voice, updated)[0].captions[0].text, 'Rain descends.');
  assert.match(exportCaptions(updated.entries, 'srt'), /00:00:00,800/);
  assert.match(exportCaptions(updated.entries, 'vtt'), /^WEBVTT/);
  await assert.rejects(saveCaptions(project.id, {trackId: track.id, expectedRevision: 2, entries: [{...track.entries[0], endMs: 1100}]}));
});

test('publication scheduling and cancellation stay local without contacting providers', async () => {
  const prior = {...process.env};
  Object.assign(process.env, {INSTAGRAM_ACCOUNT_ID: 'test-account', INSTAGRAM_ACCESS_TOKEN: 'test-only',
    INSTAGRAM_GRAPH_VERSION: 'v99.0', CLIPZEN_PUBLIC_BASE_URL: 'https://example.test'});
  try {
    const draft = await createProject({topic: 'Publication test', requestKey: 'publish-draft'});
    const video = {id: 'vid_test', projectId: draft.id, versionId: 'ver_test', voiceoverId: 'vox_test', trackId: 'cap_test',
      captionRevision: 1, durationMs: 1000, width: 1080, height: 1920, fps: 30, file: 'vid_test.mp4', createdAt: new Date().toISOString()};
    await transaction(store => {(store.videos ??= []).push(video); return {result: null, changed: true};});
    const job = await createPublishJob({videoId: video.id, caption: 'Test caption', confirmed: true, requestKey: 'publish',
      scheduledAt: new Date(Date.now() + 60000).toISOString(), timezone: 'Asia/Kolkata'});
    assert.equal(job.status, 'scheduled');
    assert.equal((await cancelPublishJob(job.id)).status, 'cancelled');
    const immediate = await createPublishJob({videoId: video.id, caption: 'Immediate', confirmed: true, requestKey: 'immediate'});
    assert.equal((await claimPublishJob())?.id, immediate.id);
    assert.equal((await beginPublication(immediate.id)).status, 'publishing');
    await updatePreferences({instagramEnabled: false});
    assert.equal((await preferences()).instagramEnabled, false);
  } finally {
    for (const key of ['INSTAGRAM_ACCOUNT_ID', 'INSTAGRAM_ACCESS_TOKEN', 'INSTAGRAM_GRAPH_VERSION', 'CLIPZEN_PUBLIC_BASE_URL']) {
      if (prior[key] === undefined) delete process.env[key]; else process.env[key] = prior[key];
    }
  }
});
