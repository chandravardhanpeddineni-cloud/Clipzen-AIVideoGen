// Isolated local replica-set smoke test. Requires a mongod executable.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {MongoClient} from 'mongodb';
import {createProject, getProject, listProjects, updateProject, deleteProject} from '../src/projects/store';

const directory = await mkdtemp(join(tmpdir(), 'clipzen-mongo-smoke-'));
const probe = createServer();
probe.listen(0, '127.0.0.1'); await once(probe, 'listening');
const address = probe.address(); assert.ok(address && typeof address !== 'string');
const port = address.port;
await new Promise<void>(done => probe.close(() => done()));
const server = spawn(process.env.MONGOD_BINARY || 'mongod', ['--dbpath', directory, '--bind_ip', '127.0.0.1',
  '--port', String(port), '--replSet', 'clipzen-test', '--quiet'], {stdio: ['ignore', 'pipe', 'pipe']});
server.stdout.resume(); server.stderr.resume();
let admin: MongoClient | undefined;
try {
  const direct = 'mongodb://127.0.0.1:' + port + '/?directConnection=true';
  for (let i = 0; i < 100; i++) {
    try {admin = await new MongoClient(direct, {serverSelectionTimeoutMS: 300}).connect(); break;}
    catch {await new Promise(done => setTimeout(done, 100));}
  }
  assert.ok(admin, 'Local MongoDB did not start.');
  await admin.db('admin').command({replSetInitiate: {_id: 'clipzen-test', members: [{_id: 0, host: '127.0.0.1:' + port}]}});
  for (let i = 0; i < 100; i++) {
    if ((await admin.db('admin').command({hello: 1})).isWritablePrimary) break;
    await new Promise(done => setTimeout(done, 100));
  }
  process.env.CLIPZEN_STORE = 'mongodb';
  process.env.MONGODB_URI = direct;
  process.env.MONGODB_DATABASE = 'clipzen_smoke';
  const draft = await createProject({topic: 'Mongo draft', requestKey: 'mongo'});
  assert.equal((await getProject(draft.id)).title, 'Mongo draft');
  const updated = await updateProject(draft.id, {expectedRevision: 1, changes: {title: 'Updated draft'}});
  assert.equal(updated.revision, 2);
  assert.equal((await listProjects()).items.length, 1);
  await deleteProject(draft.id);
  assert.equal((await listProjects()).items.length, 0);
  console.log('Isolated MongoDB transaction smoke test passed.');
} finally {
  const global = globalThis as typeof globalThis & {__clipzenMongo?: Promise<MongoClient>};
  if (global.__clipzenMongo) await (await global.__clipzenMongo).close();
  await admin?.close();
  if (server.exitCode === null) {server.kill(); await once(server, 'exit');}
  await rm(directory, {recursive: true, force: true});
}
