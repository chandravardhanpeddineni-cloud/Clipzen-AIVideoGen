// Offline local smoke test. It creates only a temporary project and a three-frame MP4.
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, rm, stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {approveVersion, createProject, enqueuePlanning, enqueueWork, getPlanningJob, getProject, runPlanningJob, transaction, workflowBundle} from '../src/projects/store';
import {audioRoot, videoPath} from '../src/media/narration';
import {runWorkflowJob} from '../src/workflow/runner';
import type {Plan} from '../src/types';

const directory = await mkdtemp(join(tmpdir(), 'clipzen-render-smoke-'));
process.env.CLIPZEN_DATA_DIR = directory;
process.env.CLIPZEN_STORE = 'file';
try {
  await mkdir(audioRoot(), {recursive: true});
  const draft = await createProject({topic: 'Offline render smoke', requestKey: 'smoke'});
  const planning = await enqueuePlanning(draft.id, {expectedRevision: 1, requestKey: 'plan'});
  const scene = {title: 'Test scene', narration: 'Test.', visual: 'flow' as const, labels: ['A', 'B']};
  const plan: Plan = {title: 'Offline smoke', scenes: [scene, scene, scene, scene]};
  await runPlanningJob(planning.jobId, async () => plan);
  let project = await getProject(draft.id);
  assert.ok(project.currentVersionId);
  await approveVersion(project.id, project.currentVersionId, project.revision);
  project = await getProject(project.id);
  const voice = {id: 'vox_smoke', projectId: project.id, versionId: project.currentVersionId!, voiceKey: project.voiceKey,
    durationMs: 100, trackId: 'cap_smoke', createdAt: new Date().toISOString(),
    scenes: [{...scene, audio: '', durationInFrames: 3, captions: [{text: 'Test.', start: 0, end: .1}]}]};
  const track = {id: 'cap_smoke', projectId: project.id, voiceoverId: voice.id, revision: 1, edited: false,
    createdAt: new Date().toISOString(), entries: [{id: 'entry', startMs: 0, endMs: 100, text: 'Test.'}]};
  await transaction(store => {(store.voiceovers ??= []).push(voice); (store.tracks ??= []).push(track); return {result: null, changed: true};});
  const job = await enqueueWork(project.id, 'render', {expectedRevision: project.revision, requestKey: 'render',
    work: {versionId: project.currentVersionId, voiceoverId: voice.id, trackId: track.id, captionRevision: 1}});
  await runWorkflowJob(job.jobId);
  assert.equal((await getPlanningJob(job.jobId)).status, 'ready');
  const {video} = await workflowBundle(project.id);
  assert.ok(video);
  assert.ok((await stat(videoPath(video.id))).size > 0);
  console.log('Offline render smoke test passed.');
} finally {await rm(directory, {recursive: true, force: true});}
