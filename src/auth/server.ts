import {betterAuth} from 'better-auth';
import {mongodbAdapter} from '@better-auth/mongo-adapter';
import Database from 'better-sqlite3';
import {getMigrations} from 'better-auth/db/migration';
import {MongoClient} from 'mongodb';
import {randomBytes} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {NextResponse} from 'next/server';
import {claimLegacyProjects} from '../projects/store';
import {withMemberContext} from './member-context';

const dataDirectory = resolve(process.env.CLIPZEN_DATA_DIR || '.data');
mkdirSync(dataDirectory, {recursive: true});
const sqlitePath = join(dataDirectory, 'auth.sqlite');
const usingMongo = process.env.CLIPZEN_STORE === 'mongodb';
let sqlite: Database.Database | undefined;
let authDatabase: any;
let mongoClient: MongoClient | undefined;
const globalMongo = globalThis as typeof globalThis & {__clipzenAuthMongo?: MongoClient};

function localSecret() {
  const path = join(dataDirectory, 'auth.secret');
  try {return readFileSync(path, 'utf8').trim();}
  catch {
    const value = randomBytes(48).toString('base64url');
    try {writeFileSync(path, value, {flag: 'wx', mode: 0o600}); return value;}
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      return readFileSync(path, 'utf8').trim();
    }
  }
}

let claimBootstrap: (email: string) => Promise<boolean>;
if (usingMongo) {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required when CLIPZEN_STORE=mongodb.');
  mongoClient = globalMongo.__clipzenAuthMongo ?? new MongoClient(uri, {serverSelectionTimeoutMS: 5000});
  globalMongo.__clipzenAuthMongo = mongoClient;
  const db = mongoClient.db(process.env.MONGODB_DATABASE || 'clipzen');
  authDatabase = mongodbAdapter(db, {client: mongoClient});
  claimBootstrap = async email => {
    try {
      const result = await db.collection<{_id: string; email: string; createdAt: Date}>('clipzen_auth_control').updateOne({_id: 'initial-admin'},
        {$setOnInsert: {email, createdAt: new Date()}}, {upsert: true});
      return result.upsertedCount === 1;
    } catch (error) {
      if ((error as {code?: number}).code === 11000) return false;
      throw error;
    }
  };
} else {
  sqlite = new Database(sqlitePath);
  sqlite.pragma('journal_mode = WAL');
  sqlite.exec('CREATE TABLE IF NOT EXISTS clipzen_auth_control (id INTEGER PRIMARY KEY CHECK (id = 1), email TEXT NOT NULL, created_at TEXT NOT NULL)');
  authDatabase = sqlite;
  claimBootstrap = async email => sqlite!.prepare(
    'INSERT OR IGNORE INTO clipzen_auth_control (id, email, created_at) VALUES (1, ?, ?)',
  ).run(email, new Date().toISOString()).changes === 1;
}

const approvedEmails = new Set((process.env.CLIPZEN_APPROVED_EMAILS || '').split(',')
  .map(email => email.trim().toLowerCase()).filter(Boolean));

export const auth = betterAuth({
  appName: 'Clipzen Studio',
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
  secret: process.env.BETTER_AUTH_SECRET || localSecret(),
  database: authDatabase,
  trustedOrigins: process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : ['http://localhost:3000'],
  emailAndPassword: {enabled: true, minPasswordLength: 12, autoSignIn: true},
  user: {additionalFields: {
    approved: {type: 'boolean', required: false, defaultValue: false, input: false},
    role: {type: ['admin', 'member'], required: false, defaultValue: 'member', input: false},
  }},
  databaseHooks: {user: {create: {before: async user => {
    const first = await claimBootstrap(user.email.toLowerCase());
    if (!first && !approvedEmails.has(user.email.toLowerCase())) return false;
    return {data: {approved: true, role: first ? 'admin' : 'member'}};
  }}}},
  advanced: {useSecureCookies: process.env.NODE_ENV === 'production'},
});

export const authReady = usingMongo
  ? Promise.resolve()
  : getMigrations(auth.options).then(({runMigrations}) => runMigrations());

type Session = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;
export type AuthenticatedMember = Session['user'];

const claimedAdmins = new Set<string>();
async function claimLegacyData(member: AuthenticatedMember) {
  if (member.role !== 'admin' || claimedAdmins.has(member.id)) return;
  await claimLegacyProjects(member.id);
  claimedAdmins.add(member.id);
}

export async function withMemberRoute(request: Request,
  operation: (member: AuthenticatedMember) => Promise<Response>, adminOnly = false) {
  await authReady;
  const session = await auth.api.getSession({headers: request.headers});
  if (!session?.user.approved) return NextResponse.json({code: 'SIGN_IN_REQUIRED', message: 'Sign in to continue.'}, {status: 401});
  if (adminOnly && session.user.role !== 'admin') return NextResponse.json({code: 'ADMIN_REQUIRED', message: 'Administrator access is required.'}, {status: 403});
  await claimLegacyData(session.user);
  return withMemberContext(session.user.id, () => operation(session.user));
}

export async function withPageMember<T>(operation: (member: AuthenticatedMember) => Promise<T>): Promise<T> {
  await authReady;
  const session = await auth.api.getSession({headers: await headers()});
  if (!session?.user.approved) redirect('/sign-in');
  await claimLegacyData(session.user);
  return withMemberContext(session.user.id, () => operation(session.user));
}
