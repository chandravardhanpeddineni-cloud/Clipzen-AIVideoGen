import {randomUUID} from 'node:crypto';
import {find, transaction, ProjectError} from '../projects/store';
import {currentMemberId} from '../auth/member-context';
import {isR2Configured} from '../media/r2';
import type {PublishJob, Preferences} from './publishing-types';

const defaults: Preferences = {voiceKey: 'indian-female', instagramEnabled: true};
function publicJob(job: PublishJob & {requestKey: string}) {
  const {requestKey: _key, ...view} = job; return view;
}
export function preferences() {
  return transaction(store => {
    const ownerId = currentMemberId() ?? 'local';
    const value = store.preferences;
    const result = !value ? defaults : 'voiceKey' in value ? value as Preferences : value[ownerId] ?? defaults;
    return {result};
  });
}
export function updatePreferences(input: Record<string, unknown>) {
  return transaction(store => {
    const ownerId = currentMemberId() ?? 'local';
    const saved = store.preferences;
    const all: Record<string, Preferences> = !saved ? {} : 'voiceKey' in saved ? {local: saved as Preferences} : saved as Record<string, Preferences>;
    const current = all[ownerId] ?? defaults;
    const voiceKey = input.voiceKey ?? current.voiceKey;
    const instagramEnabled = input.instagramEnabled ?? current.instagramEnabled;
    if ((voiceKey !== 'indian-male' && voiceKey !== 'indian-female') || typeof instagramEnabled !== 'boolean')
      throw new ProjectError(400, 'INVALID_INPUT', 'Invalid workspace preference.');
    const updated: Preferences = {voiceKey: voiceKey as Preferences['voiceKey'], instagramEnabled: instagramEnabled as boolean};
    store.preferences = {...all, [ownerId]: updated};
    if (!instagramEnabled) for (const job of store.publishJobs ?? []) {
      const project = store.projects.find(p => p.id === job.projectId && p.ownerId === ownerId);
      if (project && (job.status === 'scheduled' || job.status === 'queued')) Object.assign(job, {status: 'cancelled', updatedAt: new Date().toISOString()});
    }
    return {result: updated, changed: true};
  });
}
export function connectionConfig() {
  const accountId = process.env.INSTAGRAM_ACCOUNT_ID, token = process.env.INSTAGRAM_ACCESS_TOKEN;
  const version = process.env.INSTAGRAM_GRAPH_VERSION, baseUrl = process.env.CLIPZEN_PUBLIC_BASE_URL?.trim() || '';
  if (!accountId || !token || !version || !/^v\d+\.\d+$/.test(version) || (!baseUrl && !isR2Configured())) return null;
  if (baseUrl) {try {if (new URL(baseUrl).protocol !== 'https:') return null;} catch {return null;}}
  return {accountId, token, version, baseUrl: baseUrl.replace(/\/$/, ''), username: process.env.INSTAGRAM_ACCOUNT_NAME || 'Instagram account'};
}
export async function connectionView() {
  const prefs = await preferences(), config = connectionConfig();
  return config && prefs.instagramEnabled ? {id: config.accountId, username: config.username, state: 'configured' as const} : null;
}
export function listPublishJobs() {
  return transaction(store => {
    const ownerId = currentMemberId();
    const items = (store.publishJobs ?? []).filter(job => {
      const project = store.projects.find(p => p.id === job.projectId);
      return project && (!ownerId || project.ownerId === ownerId);
    });
    return {result: items.map(publicJob).reverse()};
  });
}
export async function createPublishJob(input: Record<string, unknown>) {
  const config = connectionConfig();
  if (!config || !(await preferences()).instagramEnabled) throw new ProjectError(503, 'CONNECTION_UNAVAILABLE', 'Configure an Instagram account and public media URL first.');
  if (input.confirmed !== true || typeof input.requestKey !== 'string' || !input.requestKey || typeof input.caption !== 'string' || input.caption.length > 2200)
    throw new ProjectError(400, 'INVALID_INPUT', 'Confirm the destination and enter a caption of up to 2200 characters.');
  let scheduledAt: string | null = null, timezone: string | null = null;
  if (input.scheduledAt) {
    const time = Date.parse(String(input.scheduledAt));
    if (!Number.isFinite(time) || time <= Date.now() || typeof input.timezone !== 'string') throw new ProjectError(400, 'INVALID_INPUT', 'Choose a future time and timezone.');
    try {new Intl.DateTimeFormat('en', {timeZone: input.timezone}).format();} catch {throw new ProjectError(400, 'INVALID_INPUT', 'Choose a valid timezone.');}
    scheduledAt = new Date(time).toISOString(); timezone = input.timezone;
  }
  return transaction(store => {
    const video = store.videos?.find(v => v.id === input.videoId);
    if (!video) throw new ProjectError(404, 'NOT_FOUND', 'Video not found.');
    find(store, video.projectId);
    const existing = store.publishJobs?.find(j => j.requestKey === input.requestKey);
    if (existing) {
      if (existing.videoId !== video.id || existing.caption !== input.caption || existing.scheduledAt !== scheduledAt || existing.timezone !== timezone)
        throw new ProjectError(409, 'REQUEST_CONFLICT', 'Request key already used.');
      return {result: publicJob(existing)};
    }
    const now = new Date().toISOString();
    const job: PublishJob & {requestKey: string} = {id: 'pub_' + randomUUID(), projectId: video.projectId, videoId: video.id,
      caption: input.caption as string, username: config.username, accountId: config.accountId, scheduledAt, timezone, status: scheduledAt ? 'scheduled' : 'queued',
      mediaId: null, error: null, createdAt: now, updatedAt: now, requestKey: input.requestKey as string};
    (store.publishJobs ??= []).push(job);
    return {result: publicJob(job), changed: true};
  });
}
export function cancelPublishJob(id: string) {
  return transaction(store => {
    const job = store.publishJobs?.find(j => j.id === id);
    if (!job) throw new ProjectError(404, 'NOT_FOUND', 'Publish job not found.');
    find(store, job.projectId);
    if (!['scheduled', 'queued'].includes(job.status)) throw new ProjectError(409, 'STATE_CONFLICT', 'Publication has already started.');
    Object.assign(job, {status: 'cancelled', updatedAt: new Date().toISOString()});
    return {result: publicJob(job), changed: true};
  });
}
export function claimPublishJob() {
  return transaction(store => {
    const job = (store.publishJobs ?? []).find(j => {
      const project = store.projects.find(p => p.id === j.projectId);
      const all = store.preferences;
      const ownerPrefs = !all ? defaults : 'voiceKey' in all ? all as Preferences : (all[project?.ownerId ?? ''] ?? defaults);
      return project && (j.status === 'queued' || (j.status === 'scheduled' && Date.parse(j.scheduledAt!) <= Date.now())) && ownerPrefs.instagramEnabled;
    });
    if (!job) return {result: null};
    const project = store.projects.find(p => p.id === job.projectId);
    const all = store.preferences;
    const ownerPrefs = !all ? defaults : 'voiceKey' in all ? all as Preferences : (all[project?.ownerId ?? ''] ?? defaults);
    if (!project || project.deletedAt || !ownerPrefs.instagramEnabled) {
      Object.assign(job, {status: 'cancelled', updatedAt: new Date().toISOString()});
      return {result: null, changed: true};
    }
    Object.assign(job, {status: 'preparing', updatedAt: new Date().toISOString()});
    return {result: publicJob(job), changed: true};
  });
}
export function updatePublishJob(id: string, changes: Partial<Pick<PublishJob, 'status' | 'mediaId' | 'error'>>) {
  return transaction(store => {
    const job = store.publishJobs?.find(j => j.id === id);
    if (!job) throw new ProjectError(404, 'NOT_FOUND', 'Publish job not found.');
    find(store, job.projectId);
    Object.assign(job, changes, {updatedAt: new Date().toISOString()});
    return {result: publicJob(job), changed: true};
  });
}

export function beginPublication(id: string) {
  return transaction(store => {
    const job = store.publishJobs?.find(j => j.id === id);
    if (!job || job.status !== 'preparing') throw new ProjectError(409, 'STATE_CONFLICT', 'Publication is no longer active.');
    find(store, job.projectId);
    const project = store.projects.find(p => p.id === job.projectId);
    const all = store.preferences;
    const ownerPrefs = !all ? defaults : 'voiceKey' in all ? all as Preferences : (all[project?.ownerId ?? ''] ?? defaults);
    if (!ownerPrefs.instagramEnabled || connectionConfig()?.accountId !== job.accountId)
      throw new ProjectError(409, 'STATE_CONFLICT', 'Connection changed or is disconnected.');
    Object.assign(job, {status: 'publishing', updatedAt: new Date().toISOString()});
    return {result: publicJob(job), changed: true};
  });
}
export function recoverStalePublications() {
  return transaction(store => {
    let changed = false;
    for (const job of store.publishJobs ?? []) {
      if (['preparing', 'publishing'].includes(job.status) && Date.now() - Date.parse(job.updatedAt) > 10 * 60000) {
        Object.assign(job, {status: 'failed', updatedAt: new Date().toISOString(),
          error: 'Publication was interrupted. Check Instagram before creating another publish job.'});
        changed = true;
      }
    }
    return {result: null, changed};
  });
}
export function getPublishJob(id: string) {
  return transaction(store => {
    const job = store.publishJobs?.find(j => j.id === id);
    if (!job) throw new ProjectError(404, 'NOT_FOUND', 'Publish job not found.');
    find(store, job.projectId);
    return {result: publicJob(job)};
  });
}
