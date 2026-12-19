import {MongoClient, type Document, type AnyBulkWriteOperation} from 'mongodb';
import type {Store} from './store';

type RecordDocument = {_id: string; value: Document};
type MongoGlobal = typeof globalThis & {__clipzenMongo?: Promise<MongoClient>};
const collections = ['projects', 'jobs', 'versions', 'voiceovers', 'tracks', 'videos', 'publishJobs'] as const;

function client() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required for the MongoDB store.');
  const global = globalThis as MongoGlobal;
  if (!global.__clipzenMongo) {
    const connection = new MongoClient(uri, {serverSelectionTimeoutMS: 5000}).connect();
    global.__clipzenMongo = connection;
    void connection.catch(() => {if (global.__clipzenMongo === connection) delete global.__clipzenMongo;});
  }
  return global.__clipzenMongo;
}
function records(store: Store, name: typeof collections[number]): RecordDocument[] {
  const values = (store[name] ?? []) as unknown as Document[];
  return values.map(value => ({_id: String(value.id) + (name === 'tracks' ? ':' + value.revision : ''), value}));
}

// The local store's operations run inside one Atlas transaction. A shared
// revision document serializes updates across application processes.
export async function mongoTransaction<T>(operation: (store: Store) => {result: T; changed?: boolean}): Promise<T> {
  const connection = await client();
  const db = connection.db(process.env.MONGODB_DATABASE || 'clipzen');
  const marker = db.collection<{_id: string; revision: number}>('workspace_state');
  await marker.updateOne({_id: 'local-workspace'}, {$setOnInsert: {revision: 0}}, {upsert: true});
  const session = connection.startSession();
  try {
    return await session.withTransaction(async () => {
      await marker.updateOne({_id: 'local-workspace'}, {$inc: {revision: 1}}, {session});
      const store: Record<string, unknown> = {};
      for (const name of collections) {
        const docs = await db.collection<RecordDocument>('clipzen_' + name).find({}, {session}).toArray();
        store[name] = docs.map(doc => doc.value);
      }
      const preferenceDocs = await db.collection<RecordDocument>('clipzen_preferences').find({}, {session}).toArray();
      store.preferences = Object.fromEntries(preferenceDocs.map(doc => [
        doc._id === 'local-workspace' ? 'local' : doc._id, doc.value,
      ]));
      const typed = store as unknown as Store;
      // Copy before the operation mutates the in-memory records.
      const before = new Map(collections.map(name => [name, new Map(records(typed, name).map(doc => [doc._id, JSON.stringify(doc.value)]))]));
      const previousPreferences = JSON.stringify(typed.preferences ?? null);
      const oldPreferences = (typed.preferences && !('voiceKey' in typed.preferences)
        ? typed.preferences : typed.preferences ? {local: typed.preferences} : {}) as Record<string, unknown>;
      const {result, changed} = operation(typed);
      if (changed) {
        for (const name of collections) {
          const collection = db.collection<RecordDocument>('clipzen_' + name);
          const old = before.get(name)!;
          const current = records(typed, name);
          const operations: AnyBulkWriteOperation<RecordDocument>[] = current.filter(doc => old.get(doc._id) !== JSON.stringify(doc.value))
            .map(doc => ({replaceOne: {filter: {_id: doc._id}, replacement: doc, upsert: true}}));
          const ids = new Set(current.map(doc => doc._id));
          for (const id of old.keys()) if (!ids.has(id)) operations.push({deleteOne: {filter: {_id: id}}});
          if (operations.length) await collection.bulkWrite(operations, {session});
        }
        if (typed.preferences && previousPreferences !== JSON.stringify(typed.preferences)) {
          const preferences = typed.preferences as Record<string, unknown>;
          const collection = db.collection<RecordDocument>('clipzen_preferences');
          for (const [ownerId, value] of Object.entries(preferences)) {
            const id = ownerId === 'local' ? 'local-workspace' : ownerId;
            await collection.replaceOne({_id: id}, {value: value as Document}, {upsert: true, session});
          }
          for (const ownerId of Object.keys(oldPreferences)) {
            if (ownerId in preferences) continue;
            const id = ownerId === 'local' ? 'local-workspace' : ownerId;
            await collection.deleteOne({_id: id}, {session});
          }
        }
      }
      return result;
    });
  } finally {await session.endSession();}
}
