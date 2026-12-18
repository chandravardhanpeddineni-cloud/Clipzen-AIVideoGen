import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createProject, enqueuePlanning, getPlanningJob, getPlanningVersion, getProject, ProjectError, runPlanningJob, updateProject} from '../src/projects/store';
import type {Plan} from '../src/types';

const directory = await mkdtemp(join(tmpdir(), 'clipzen-planning-test-'));
process.env.CLIPZEN_DATA_DIR = directory;
process.env.CLIPZEN_STORE = 'file';
after(async () => {await rm(directory, {recursive: true, force: true});});
const plan: Plan = {title: 'Water cycle', scenes: Array.from({length: 6}, (_, i) => ({
  title: 'Scene ' + i, narration: 'Explain this step.', visual: 'flow', labels: ['Water', 'Cloud'],
}))};
test('voice selection persists and planning handoff produces a reviewable version', async () => {
  const draft = await createProject({topic: 'Water cycle', voiceKey: 'indian-male', notes: 'For beginners', requestKey: 'draft'});
  const edited = await updateProject(draft.id, {expectedRevision: 1, changes: {voiceKey: 'indian-female'}});
  assert.equal(edited.voiceKey, 'indian-female');
  await assert.rejects(updateProject(draft.id, {expectedRevision: 2, changes: {voiceKey: 'unknown'}}), (e: unknown) => e instanceof ProjectError && e.status === 400);
  const job = await enqueuePlanning(draft.id, {expectedRevision: 2, requestKey: 'plan'});
  assert.equal((await enqueuePlanning(draft.id, {expectedRevision: 2, requestKey: 'plan'})).jobId, job.jobId);
  assert.equal((await getPlanningJob(job.jobId)).status, 'queued');
  await assert.rejects(updateProject(draft.id, {expectedRevision: 3, changes: {title: 'Busy'}}), (e: unknown) => e instanceof ProjectError && e.status === 409);
  await runPlanningJob(job.jobId, async (topic, notes) => {
    assert.equal(topic, 'Water cycle'); assert.equal(notes, 'For beginners'); return plan;
  });
  const finished = await getPlanningJob(job.jobId);
  assert.equal(finished.status, 'ready');
  assert.ok(finished.resultId);
  assert.deepEqual((await getPlanningVersion(finished.resultId)).plan, plan);
  assert.equal((await getProject(draft.id)).status, 'reviewing');
});
test('failed planning leaves a draft available for retry', async () => {
  const draft = await createProject({topic: 'Solar panels', requestKey: 'failure-draft'});
  const job = await enqueuePlanning(draft.id, {expectedRevision: 1, requestKey: 'failure-plan'});
  await runPlanningJob(job.jobId, async () => {throw new Error('Unavailable');});
  assert.equal((await getPlanningJob(job.jobId)).status, 'failed');
  const saved = await getProject(draft.id);
  assert.equal(saved.activeJobId, null);
  assert.equal(saved.status, 'draft');
  assert.equal((await enqueuePlanning(draft.id, {expectedRevision: saved.revision, requestKey: 'retry'})).status, 'queued');
});
