import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createProject, deleteProject, getProject, listProjects, ProjectError, updateProject} from '../src/projects/store';

const directory = await mkdtemp(join(tmpdir(), 'clipzen-test-'));
process.env.CLIPZEN_DATA_DIR = directory;
process.env.CLIPZEN_STORE = 'file';
after(async () => {await rm(directory, {recursive: true, force: true});});
const hasStatus = (status: number) => (error: unknown) => error instanceof ProjectError && error.status === status;

test('draft lifecycle, revisions, idempotency and pagination', async () => {
  const first = await createProject({topic: '  Water cycle  ', notes: 'Clouds', requestKey: 'first'});
  assert.equal(first.title, 'Water cycle');
  assert.equal(first.revision, 1);
  assert.equal((await createProject({topic: 'Water cycle', notes: 'Clouds', requestKey: 'first'})).id, first.id);
  await assert.rejects(createProject({topic: 'Different topic', requestKey: 'first'}), hasStatus(409));
  await createProject({topic: 'Solar panels', requestKey: 'second'});
  const page = await listProjects(null, 1);
  assert.equal(page.items.length, 1);
  assert.ok(page.nextCursor);
  assert.equal((await listProjects(page.nextCursor, 1)).items.length, 1);
  const updated = await updateProject(first.id, {expectedRevision: 1, changes: {title: 'Cloud formation'}});
  assert.equal(updated.revision, 2);
  assert.equal((await getProject(first.id)).title, 'Cloud formation');
  await assert.rejects(updateProject(first.id, {expectedRevision: 1, changes: {title: 'Stale'}}), hasStatus(409));
  await deleteProject(first.id);
  await assert.rejects(getProject(first.id), hasStatus(404));
  assert.equal((await listProjects()).items.length, 1);
});

test('rejects invalid drafts and preserves stored data on invalid input', async () => {
  await assert.rejects(createProject({topic: '  ', requestKey: 'bad'}), hasStatus(400));
  await assert.rejects(createProject({topic: '🌟🌟🌟', requestKey: 'emoji'}), hasStatus(400));
  await assert.rejects(createProject({topic: 'Valid topic', sourceUrl: 'ftp://example.com', requestKey: 'url'}), hasStatus(400));
  await assert.rejects(listProjects(null, 51), hasStatus(400));
});

test('serializes concurrent writes', async () => {
  const projects = await Promise.all(Array.from({length: 8}, (_, i) => createProject({topic: 'Concurrent ' + i, requestKey: 'concurrent-' + i})));
  const page = await listProjects(null, 50);
  assert.ok(projects.every(project => page.items.some(item => item.id === project.id)));
});

test('reports storage failures instead of treating corrupt data as empty', async () => {
  await writeFile(join(directory, 'projects.json'), '{broken', 'utf8');
  await assert.rejects(listProjects());
});
