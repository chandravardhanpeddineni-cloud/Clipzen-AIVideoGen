import {randomUUID} from 'node:crypto';
import {mkdir, readFile, rename, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import type {Project, ProjectCard, ProjectPage, VoiceKey} from './types';
import type {PlanningJob, PlanningVersion, JobRef} from '../planning/types';
import type {Plan} from '../types';
import {parseIllustration} from '../visuals/spec';
import {currentMemberId} from '../auth/member-context';
import type {CaptionTrack, Voiceover, Video, WorkInput} from '../workflow/types';
import type {PublishJob, Preferences} from '../workflow/publishing-types';
import {mongoTransaction} from './mongo-store';

type StoredProject = Project & {ownerId?: string; deletedAt: string | null; purgeAfter: string | null; requestKey: string; requestFingerprint: string};
export type StoredJob = PlanningJob & {requestKey: string; expectedRevision: number; input?: WorkInput};
export type Store = {projects: StoredProject[]; jobs?: StoredJob[]; versions?: PlanningVersion[]; voiceovers?: Voiceover[]; tracks?: CaptionTrack[]; videos?: Video[]; publishJobs?: (PublishJob & {requestKey: string})[]; preferences?: Preferences | Record<string, Preferences>};
type QueueGlobal = typeof globalThis & {__clipzenProjectQueue?: Promise<unknown>};

export class ProjectError extends Error {
  constructor(public status: number, public code: string, message: string) {super(message);}
}
const invalid = (message: string): never => {throw new ProjectError(400, 'INVALID_INPUT', message);};
const missing = (): never => {throw new ProjectError(404, 'NOT_FOUND', 'Project not found.');};
const directory = () => resolve(process.env.CLIPZEN_DATA_DIR || '.data');
const file = () => join(directory(), 'projects.json');

async function readStore(): Promise<Store> {
  try {
    const data = JSON.parse(await readFile(file(), 'utf8')) as Store;
    if (!Array.isArray(data.projects)) throw new Error('Invalid project store.');
    return data;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {projects: []};
    throw error;
  }
}

// Serialize operations in this local Node process, including across dev reloads.
export function transaction<T>(operation: (store: Store) => {result: T; changed?: boolean}): Promise<T> {
  const shared = globalThis as QueueGlobal;
  const previous = shared.__clipzenProjectQueue ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(async () => {
    if (process.env.CLIPZEN_STORE === 'mongodb') return mongoTransaction(operation);
    const store = await readStore();
    const {result, changed} = operation(store);
    if (changed) {
      await mkdir(directory(), {recursive: true});
      const temporary = file() + '.' + randomUUID() + '.tmp';
      await writeFile(temporary, JSON.stringify(store, null, 2), 'utf8');
      await rename(temporary, file());
    }
    return result;
  });
  shared.__clipzenProjectQueue = next;
  return next;
}
function publicProject(stored: StoredProject): Project {
  const {deletedAt: _deleted, purgeAfter: _purge, requestKey: _key, requestFingerprint: _fingerprint, ownerId: _owner, ...project} = stored;
  return project;
}
function card(project: Project): ProjectCard {
  const {id, title, status, thumbnailUrl, durationMs, createdAt, updatedAt} = project;
  return {id, title, status, thumbnailUrl, durationMs, createdAt, updatedAt};
}
function text(value: unknown, name: string, max: number, min = 0): string {
  if (typeof value !== 'string') return invalid(name + ' must be text.');
  const result = value.trim();
  if (result.length < min || result.length > max) return invalid(name + ' must be between ' + min + ' and ' + max + ' characters.');
  return result;
}
function source(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  const result = text(value, 'Source URL', 2048);
  try {const url = new URL(result); if (!['http:', 'https:'].includes(url.protocol)) return invalid('Enter an HTTP or HTTPS source URL.');}
  catch {return invalid('Enter an HTTP or HTTPS source URL.');}
  return result;
}
export function find(store: Store, id: string) {
  const ownerId = currentMemberId();
  return store.projects.find(p => p.id === id && !p.deletedAt && (!ownerId || p.ownerId === ownerId)) ?? missing();
}
export function claimLegacyProjects(ownerId: string) {
  return transaction(store => {
    let changed = false;
    for (const project of store.projects) {
      if (!project.ownerId) {project.ownerId = ownerId; changed = true;}
    }
    const preferences = store.preferences;
    if (preferences && 'voiceKey' in preferences) {
      store.preferences = {[ownerId]: preferences as Preferences};
      changed = true;
    } else if (preferences && preferences.local && !preferences[ownerId]) {
      store.preferences = {...preferences, [ownerId]: preferences.local};
      delete (store.preferences as Record<string, Preferences>).local;
      changed = true;
    }
    return {result: null, changed};
  });
}
export function listProjects(cursor: string | null = null, limit = 20): Promise<ProjectPage> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) return Promise.reject(new ProjectError(400, 'INVALID_INPUT', 'Limit must be between 1 and 50.'));
  return transaction(store => {
    const ownerId = currentMemberId();
    const all = store.projects.filter(p => !p.deletedAt && (!ownerId || p.ownerId === ownerId)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id));
    const index = cursor ? all.findIndex(p => p.id === cursor) : -1;
    if (cursor && index < 0) throw new ProjectError(400, 'INVALID_CURSOR', 'Refresh the library to continue.');
    const items = all.slice(index + 1, index + 1 + limit);
    return {result: {items: items.map(card), nextCursor: index + 1 + limit < all.length ? items.at(-1)!.id : null}};
  });
}
export function getProject(id: string): Promise<Project> {
  return transaction(store => ({result: publicProject(find(store, id))}));
}
export async function createProject(input: Record<string, unknown>): Promise<Project> {
  const topic = text(input.topic, 'Topic', 200, 3);
  if (!/[\p{L}\p{N}]/u.test(topic)) return Promise.reject(new ProjectError(400, 'INVALID_INPUT', 'Topic must contain text.'));
  const notes = text(input.notes ?? '', 'Notes', 5000);
  const sourceUrl = source(input.sourceUrl);
  const voiceKey = input.voiceKey ?? 'indian-female';
  if (voiceKey !== 'indian-male' && voiceKey !== 'indian-female') return Promise.reject(new ProjectError(400, 'INVALID_INPUT', 'Choose a valid voice.'));
  const requestKey = text(input.requestKey, 'Request key', 128, 1);
  const fingerprint = JSON.stringify({topic, notes, sourceUrl, voiceKey});
  const ownerId = currentMemberId() ?? 'local';
  return transaction(store => {
    const existing = store.projects.find(p => p.ownerId === ownerId && p.requestKey === requestKey);
    if (existing) {
      if (existing.requestFingerprint !== fingerprint || existing.deletedAt) throw new ProjectError(409, 'REQUEST_CONFLICT', 'This request key was already used.');
      return {result: publicProject(existing)};
    }
    const now = new Date().toISOString();
    const project: StoredProject = {
      id: 'prj_' + randomUUID(), ownerId, title: topic, topic, notes, sourceUrl, voiceKey: voiceKey as VoiceKey,
      status: 'draft', revision: 1, thumbnailUrl: null, durationMs: null,
      currentVersionId: null, approvedVersionId: null, latestReadyVideoId: null, activeJobId: null,
      createdAt: now, updatedAt: now, deletedAt: null, purgeAfter: null, requestKey, requestFingerprint: fingerprint,
    };
    store.projects.push(project);
    return {result: publicProject(project), changed: true};
  });
}
export function updateProject(id: string, input: Record<string, unknown>): Promise<Project> {
  return transaction(store => {
    const project = find(store, id);
    if (input.expectedRevision !== project.revision) throw new ProjectError(409, 'REVISION_CONFLICT', 'This draft changed. Reload it before saving.');
    if (project.activeJobId) throw new ProjectError(409, 'JOB_ACTIVE', 'Wait for planning to finish before editing this draft.');
    if (project.status !== 'draft' && Object.keys((input.changes ?? {}) as object).some(key => key !== 'title')) throw new ProjectError(409, 'NOT_DRAFT', 'Only the title can be edited here.');
    const changes = input.changes;
    if (!changes || typeof changes !== 'object' || Array.isArray(changes)) return invalid('Provide draft changes.');
    const fields = changes as Record<string, unknown>;
    if (!Object.keys(fields).some(k => ['title', 'topic', 'notes', 'sourceUrl', 'voiceKey'].includes(k))) return invalid('Provide draft changes.');
    const title = fields.title === undefined ? project.title : text(fields.title, 'Title', 200, 1);
    const topic = fields.topic === undefined ? project.topic : text(fields.topic, 'Topic', 200, 3);
    if (!/[\p{L}\p{N}]/u.test(topic)) return invalid('Topic must contain text.');
    const notes = fields.notes === undefined ? project.notes : text(fields.notes, 'Notes', 5000);
    const sourceUrl = fields.sourceUrl === undefined ? project.sourceUrl : source(fields.sourceUrl);
    const voiceKey = fields.voiceKey === undefined ? project.voiceKey : fields.voiceKey;
    if (voiceKey !== 'indian-male' && voiceKey !== 'indian-female') return invalid('Choose a valid voice.');
    Object.assign(project, {title, topic, notes, sourceUrl, voiceKey, revision: project.revision + 1, updatedAt: new Date().toISOString()});
    return {result: publicProject(project), changed: true};
  });
}
export function deleteProject(id: string): Promise<{deletedAt: string; purgeAfter: string}> {
  return transaction(store => {
    const project = find(store, id);
    const now = new Date();
    const deletedAt = now.toISOString();
    const purgeAfter = new Date(now.getTime() + 30 * 86400000).toISOString();
    Object.assign(project, {deletedAt, purgeAfter, updatedAt: deletedAt, revision: project.revision + 1});
    return {result: {deletedAt, purgeAfter}, changed: true};
  });
}

function jobRef(job: StoredJob): JobRef {
  return {jobId: job.id, status: job.status, pollUrl: '/api/jobs/' + job.id};
}
function publicJob(job: StoredJob): PlanningJob {
  const {requestKey: _key, expectedRevision: _revision, input: _input, ...result} = job;
  return result;
}
export function enqueuePlanning(id: string, input: Record<string, unknown>): Promise<JobRef> {
  return transaction(store => {
    const project = find(store, id);
    const requestKey = text(input.requestKey, 'Request key', 128, 1);
    const existing = store.jobs?.find(job => job.projectId === id && job.requestKey === requestKey);
    if (existing) {
      if (existing.expectedRevision !== input.expectedRevision) throw new ProjectError(409, 'REQUEST_CONFLICT', 'This request key was already used.');
      return {result: jobRef(existing)};
    }
    if (project.activeJobId) throw new ProjectError(409, 'JOB_ACTIVE', 'Planning is already in progress.');
    if (project.status !== 'draft') throw new ProjectError(409, 'NOT_DRAFT', 'This project already has a storyboard.');
    if (input.expectedRevision !== project.revision) throw new ProjectError(409, 'REVISION_CONFLICT', 'This draft changed. Reload it before generating.');
    const now = new Date().toISOString();
    const job: StoredJob = {id: 'job_' + randomUUID(), projectId: id, kind: 'plan', status: 'queued',
      phase: 'Waiting to plan', progress: null, attempt: 1, resultId: null, error: null,
      createdAt: now, updatedAt: now, requestKey, expectedRevision: project.revision};
    (store.jobs ??= []).push(job);
    Object.assign(project, {activeJobId: job.id, revision: project.revision + 1, updatedAt: now});
    return {result: jobRef(job), changed: true};
  });
}
export function getPlanningJob(id: string): Promise<PlanningJob> {
  return transaction(store => {
    const job = store.jobs?.find(j => j.id === id) ?? missing();
    find(store, job.projectId);
    return {result: publicJob(job)};
  });
}
export function getPlanningVersion(id: string): Promise<PlanningVersion> {
  return transaction(store => {
    const version = store.versions?.find(v => v.id === id) ?? missing();
    find(store, version.projectId);
    return {result: version};
  });
}
export async function runPlanningJob(id: string, planner: (topic: string, notes: string, sourceUrl: string | null) => Promise<Plan>) {
  const input = await transaction(store => {
    const job = store.jobs?.find(j => j.id === id) ?? missing();
    if (job.status !== 'queued') return {result: null};
    const project = store.projects.find(p => p.id === job.projectId && !p.deletedAt);
    if (!project || project.activeJobId !== id) {
      Object.assign(job, {status: 'cancelled', phase: 'Cancelled', updatedAt: new Date().toISOString()});
      return {result: null, changed: true};
    }
    Object.assign(job, {status: 'running', phase: 'Writing the storyboard', updatedAt: new Date().toISOString()});
    return {result: {topic: project.topic, notes: project.notes, sourceUrl: project.sourceUrl, attempt: job.attempt}, changed: true};
  });
  if (!input) return;
  const attempt = input.attempt;
  try {
    const plan = await planner(input.topic, input.notes, input.sourceUrl);
    if (!Array.isArray(plan.scenes) || plan.scenes.length < 4 || plan.scenes.length > 7) throw new Error('Invalid scene count.');
    await transaction(store => {
      const job = store.jobs?.find(j => j.id === id) ?? missing();
      const project = store.projects.find(p => p.id === job.projectId);
      if (job.status !== 'running' || job.attempt !== attempt) return {result: null};
      if (!project || project.deletedAt || project.activeJobId !== id) {
        Object.assign(job, {status: 'cancelled', phase: 'Cancelled', updatedAt: new Date().toISOString()});
        return {result: null, changed: true};
      }
      const now = new Date().toISOString();
      const version: PlanningVersion = {id: 'ver_' + randomUUID(), projectId: project.id, versionNumber: 1, plan, createdAt: now};
      (store.versions ??= []).push(version);
      Object.assign(job, {status: 'ready', phase: 'Storyboard ready', progress: 1, resultId: version.id, updatedAt: now});
      Object.assign(project, {status: 'reviewing', currentVersionId: version.id, activeJobId: null,
        revision: project.revision + 1, updatedAt: now});
      return {result: null, changed: true};
    });
  } catch (error) {
    const planner = error && typeof error === 'object' ? error as {code?: unknown; message?: unknown; retryable?: unknown} : null;
    const providerFailure = typeof planner?.code === 'string' && planner.code.startsWith('GEMINI_');
    const invalidPlan = typeof planner?.message === 'string' &&
      (planner.message.startsWith('Gemini repeatedly returned') || planner.message.startsWith('Gemini returned invalid JSON'));
    await transaction(store => {
      const job = store.jobs?.find(j => j.id === id) ?? missing();
      const project = store.projects.find(p => p.id === job.projectId);
      if (job.status !== 'running' || job.attempt !== attempt) return {result: null};
      const now = new Date().toISOString();
      Object.assign(job, {status: 'failed', phase: 'Planning failed', updatedAt: now,
        error: {code: providerFailure ? planner!.code as string : 'PLANNING_FAILED',
          message: providerFailure || invalidPlan ? planner!.message as string : 'Could not generate the storyboard. Check the planner configuration or retry.',
          retryable: providerFailure ? planner!.retryable === true : true}});
      if (project?.activeJobId === id) Object.assign(project, {activeJobId: null, revision: project.revision + 1, updatedAt: now});
      return {result: null, changed: true};
    });
  }
}

export function recoverStaleJob(id: string): Promise<PlanningJob> {
  return transaction(store => {
    const job = store.jobs?.find(j => j.id === id) ?? missing();
    find(store, job.projectId);
    if (job.status === 'running' && Date.now() - Date.parse(job.updatedAt) > 10 * 60000) {
      Object.assign(job, {status: 'queued', phase: 'Waiting to retry', attempt: job.attempt + 1, updatedAt: new Date().toISOString()});
      return {result: publicJob(job), changed: true};
    }
    return {result: publicJob(job)};
  });
}

export function listVersions(projectId: string) {
  return transaction(store => {
    find(store, projectId);
    return {result: (store.versions ?? []).filter(v => v.projectId === projectId).sort((a, b) => b.versionNumber - a.versionNumber).slice(0, 3)};
  });
}
export function approveVersion(projectId: string, versionId: unknown, revision: unknown) {
  return transaction(store => {
    const project = find(store, projectId);
    if (project.revision !== revision || project.activeJobId || project.currentVersionId !== versionId) throw new ProjectError(409, 'STATE_CONFLICT', 'The storyboard changed. Reload before approving.');
    const version = store.versions?.find(v => v.id === versionId && v.projectId === projectId) ?? missing();
    version.approvedAt = new Date().toISOString();
    Object.assign(project, {approvedVersionId: version.id, revision: project.revision + 1, updatedAt: version.approvedAt});
    return {result: publicProject(project), changed: true};
  });
}
export function restoreVersion(projectId: string, versionId: unknown, revision: unknown) {
  return transaction(store => {
    const project = find(store, projectId);
    if (project.revision !== revision || project.activeJobId) throw new ProjectError(409, 'STATE_CONFLICT', 'The project changed. Reload before restoring.');
    const versions = (store.versions ?? []).filter(v => v.projectId === projectId).sort((a, b) => b.versionNumber - a.versionNumber);
    const base = versions.slice(0, 3).find(v => v.id === versionId) ?? missing();
    const now = new Date().toISOString();
    const version: PlanningVersion = {...base, id: 'ver_' + randomUUID(), parentVersionId: base.id,
      versionNumber: (versions[0]?.versionNumber ?? 0) + 1, approvedAt: null, createdAt: now, instruction: 'Restored version ' + base.versionNumber};
    (store.versions ??= []).push(version);
    Object.assign(project, {currentVersionId: version.id, approvedVersionId: null, status: 'reviewing', revision: project.revision + 1, updatedAt: now});
    return {result: version, changed: true};
  });
}
export function saveVisualVersion(projectId: string, input: Record<string, unknown>) {
  return transaction(store => {
    const project = find(store, projectId);
    if (project.revision !== input.expectedRevision || project.activeJobId ||
      project.currentVersionId !== input.versionId) {
      throw new ProjectError(409, 'STATE_CONFLICT', 'The storyboard changed. Reload before saving visual edits.');
    }
    const base = store.versions?.find(v => v.id === input.versionId && v.projectId === projectId) ?? missing();
    if (!Number.isInteger(input.sceneIndex) || (input.sceneIndex as number) < 0 || (input.sceneIndex as number) >= base.plan.scenes.length) {
      return invalid('Choose a scene in the current storyboard.');
    }
    const sceneIndex = input.sceneIndex as number;
    const illustration = parseIllustration(input.illustration);
    if (!illustration) return invalid('The visual needs valid subjects and animation cues.');
    for (const cue of illustration.cues) {
      if (cue.at && !base.plan.scenes[sceneIndex].narration.toLowerCase().includes(cue.at.toLowerCase())) {
        return invalid('Each timing phrase must appear in the scene narration.');
      }
    }
    const now = new Date().toISOString();
    const versions = (store.versions ?? []).filter(v => v.projectId === projectId);
    const scenes = base.plan.scenes.map((scene, index) => index === sceneIndex ? {...scene, illustration} : scene);
    const version: PlanningVersion = {...base, id: 'ver_' + randomUUID(),
      plan: {...base.plan, scenes}, parentVersionId: base.id,
      versionNumber: (Math.max(0, ...versions.map(v => v.versionNumber)) + 1),
      approvedAt: null, createdAt: now, instruction: 'Edited visual for scene ' + (sceneIndex + 1)};
    (store.versions ??= []).push(version);
    Object.assign(project, {currentVersionId: version.id, approvedVersionId: null,
      status: 'reviewing', revision: project.revision + 1, updatedAt: now});
    return {result: version, changed: true};
  });
}
export function enqueueWork(projectId: string, kind: 'revision' | 'narration' | 'render', input: Record<string, unknown>): Promise<JobRef> {
  return transaction(store => {
    const project = find(store, projectId);
    const requestKey = text(input.requestKey, 'Request key', 128, 1);
    const previous = store.jobs?.find(j => j.projectId === projectId && j.requestKey === requestKey);
    if (previous) {
      if (previous.kind !== kind || previous.expectedRevision !== input.expectedRevision ||
        JSON.stringify(previous.input) !== JSON.stringify(input.work)) throw new ProjectError(409, 'REQUEST_CONFLICT', 'This request key was already used.');
      return {result: jobRef(previous)};
    }
    if (project.revision !== input.expectedRevision || project.activeJobId) throw new ProjectError(409, 'STATE_CONFLICT', 'The project changed or another job is active. Reload and try again.');
    const work = input.work as WorkInput | undefined;
    if (!work || typeof work.versionId !== 'string' || work.versionId !== project.currentVersionId) throw new ProjectError(409, 'STATE_CONFLICT', 'Choose the current storyboard version.');
    if (kind === 'revision') {
      text(work.instruction, 'Revision instruction', 2000, 1);
      const count = (store.jobs ?? []).filter(j => j.projectId === projectId && j.kind === 'revision' && Date.now() - Date.parse(j.createdAt) < 3600000).length;
      if (count >= 10) throw new ProjectError(429, 'LIMIT_REACHED', 'Revision limit reached. Try again later.');
    }
    if (kind === 'render' && project.approvedVersionId !== work.versionId) throw new ProjectError(409, 'APPROVAL_REQUIRED', 'Approve this version before rendering.');
    if (work.voiceoverId || work.trackId || work.captionRevision) {
      const voice = store.voiceovers?.find(v => v.id === work.voiceoverId && v.projectId === projectId && v.versionId === work.versionId);
      const track = store.tracks?.find(t => t.id === work.trackId && t.revision === work.captionRevision && t.voiceoverId === voice?.id);
      if (!voice || !track) throw new ProjectError(400, 'INVALID_INPUT', 'Choose a matching narration and caption revision.');
    }
    const now = new Date().toISOString();
    const job: StoredJob = {id: 'job_' + randomUUID(), projectId, kind, status: 'queued', phase: 'Waiting', progress: null,
      attempt: 1, resultId: null, error: null, createdAt: now, updatedAt: now, requestKey,
      expectedRevision: project.revision, input: work};
    (store.jobs ??= []).push(job);
    Object.assign(project, {activeJobId: job.id, status: kind === 'render' ? 'rendering' : 'reviewing',
      revision: project.revision + 1, updatedAt: now});
    return {result: jobRef(job), changed: true};
  });
}
export function workflowBundle(projectId: string) {
  return transaction(store => {
    const project = find(store, projectId);
    const voice = (store.voiceovers ?? []).filter(v => v.projectId === projectId && v.versionId === project.currentVersionId).at(-1) ?? null;
    const track = voice ? (store.tracks ?? []).filter(t => t.voiceoverId === voice.id).sort((a, b) => b.revision - a.revision)[0] ?? null : null;
    const video = store.videos?.find(v => v.id === project.latestReadyVideoId && v.projectId === projectId) ?? null;
    return {result: {project: publicProject(project), voice, track, video}};
  });
}
export function getVideo(id: string) {
  return transaction(store => {
    const video = store.videos?.find(v => v.id === id) ?? missing();
    find(store, video.projectId);
    return {result: video};
  });
}
export function getVoiceover(id: string) {
  return transaction(store => {
    const voice = store.voiceovers?.find(v => v.id === id) ?? missing();
    find(store, voice.projectId);
    return {result: voice};
  });
}
export function getTrack(id: string, revision?: number) {
  return transaction(store => {
    const tracks = (store.tracks ?? []).filter(t => t.id === id).sort((a, b) => b.revision - a.revision);
    const track = (revision === undefined ? tracks[0] : tracks.find(t => t.revision === revision)) ?? missing();
    find(store, track.projectId);
    return {result: track};
  });
}
export function saveCaptions(projectId: string, input: Record<string, unknown>) {
  return transaction(store => {
    const project = find(store, projectId);
    if (project.activeJobId) throw new ProjectError(409, 'STATE_CONFLICT', 'Wait for the active job to finish.');
    const tracks = (store.tracks ?? []).filter(t => t.projectId === projectId && t.id === input.trackId).sort((a, b) => b.revision - a.revision);
    const latest = tracks[0] ?? missing();
    if (latest.revision !== input.expectedRevision) throw new ProjectError(409, 'REVISION_CONFLICT', 'Captions changed. Reload before saving.');
    const voice = store.voiceovers?.find(v => v.id === latest.voiceoverId) ?? missing();
    if (!Array.isArray(input.entries) || input.entries.length !== latest.entries.length) return invalid('Keep the existing caption entries.');
    let end = 0;
    const entries = input.entries.map((raw: unknown, i: number) => {
      if (!raw || typeof raw !== 'object') return invalid('Invalid caption entry.');
      const entry = raw as Record<string, unknown>;
      const startMs = Number(entry.startMs), endMs = Number(entry.endMs);
      if (entry.id !== latest.entries[i].id || !Number.isInteger(startMs) || !Number.isInteger(endMs) ||
        startMs < end || endMs <= startMs || endMs > voice.durationMs) return invalid('Caption timings must be ordered, non-overlapping and within the audio.');
      end = endMs;
      return {id: String(entry.id), startMs, endMs, text: text(entry.text, 'Caption', 500, 1)};
    });
    const track: CaptionTrack = {...latest, revision: latest.revision + 1, entries, edited: true, createdAt: new Date().toISOString()};
    (store.tracks ??= []).push(track);
    return {result: track, changed: true};
  });
}
export function cancelWork(id: string) {
  return transaction(store => {
    const job = store.jobs?.find(j => j.id === id) ?? missing();
    const project = find(store, job.projectId);
    if (!['queued', 'running'].includes(job.status)) throw new ProjectError(409, 'STATE_CONFLICT', 'This job has already finished.');
    const now = new Date().toISOString();
    Object.assign(job, {status: 'cancelled', phase: 'Cancelled', updatedAt: now});
    if (project.activeJobId === id) Object.assign(project, {activeJobId: null, status: project.currentVersionId ? 'reviewing' : 'draft', revision: project.revision + 1, updatedAt: now});
    return {result: publicJob(job), changed: true};
  });
}
export function latestProjectJob(projectId: string, kind?: PlanningJob['kind']) {
  return transaction(store => {
    find(store, projectId);
    const job = (store.jobs ?? []).filter(j => j.projectId === projectId && (!kind || j.kind === kind)).at(-1);
    return {result: job ? publicJob(job) : null};
  });
}
