import {connectionConfig, claimPublishJob, updatePublishJob, beginPublication, recoverStalePublications} from './publishing-store';
import type {PublishJob} from './publishing-types';
import {publicVideoUrl} from '../media/r2';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
export async function publishReel(job: PublishJob, stage: (status: 'publishing') => Promise<unknown>) {
  const config = connectionConfig();
  if (!config || config.accountId !== job.accountId) throw new Error('Instagram configuration changed or is unavailable.');
  const base = 'https://graph.facebook.com/' + config.version + '/';
  const videoUrl = await publicVideoUrl(job.videoId, config.baseUrl);
  async function request(path: string, method: 'GET' | 'POST', params: Record<string, string>) {
    const body = new URLSearchParams(params);
    const response = await fetch(base + path + (method === 'GET' ? '?' + body : ''), {method,
      headers: {Authorization: 'Bearer ' + config!.token}, body: method === 'POST' ? body : undefined, signal: AbortSignal.timeout(30000)});
    if (!response.ok) throw new Error('Instagram request failed.');
    return await response.json() as {id?: string; status_code?: string};
  }
  const container = await request(encodeURIComponent(config.accountId) + '/media', 'POST', {
    media_type: 'REELS', video_url: videoUrl, caption: job.caption,
  });
  if (!container.id) throw new Error('Instagram did not return a container.');
  for (let i = 0; i < 40; i++) {
    const status = await request(encodeURIComponent(container.id), 'GET', {fields: 'status_code'});
    if (status.status_code === 'FINISHED') {
      await stage('publishing');
      const published = await request(encodeURIComponent(config.accountId) + '/media_publish', 'POST', {creation_id: container.id});
      if (!published.id) throw new Error('Publication could not be confirmed.');
      return published.id;
    }
    if (status.status_code === 'ERROR' || status.status_code === 'EXPIRED') throw new Error('Instagram processing failed.');
    await delay(5000);
  }
  throw new Error('Instagram processing timed out.');
}

type SchedulerGlobal = typeof globalThis & {__clipzenPublishing?: boolean; __clipzenScheduler?: ReturnType<typeof setInterval>};
export async function processDuePublications() {
  const shared = globalThis as SchedulerGlobal;
  if (shared.__clipzenPublishing) return;
  shared.__clipzenPublishing = true;
  try {
    await recoverStalePublications();
    for (;;) {
      const job = await claimPublishJob();
      if (!job) break;
      let publishing = false;
      try {
        const mediaId = await publishReel(job, async () => {publishing = true; await beginPublication(job.id);});
        await updatePublishJob(job.id, {status: 'published', mediaId});
      } catch {
        await updatePublishJob(job.id, {status: 'failed', error: publishing
          ? 'Publication could not be confirmed. Check Instagram before creating another publish job.'
          : 'Instagram could not process this video. Check the connection and public video URL.'});
      }
    }
  } finally {shared.__clipzenPublishing = false;}
}
export function startPublishingScheduler() {
  if (process.env.CLIPZEN_DISABLE_SCHEDULER === '1') return;
  const shared = globalThis as SchedulerGlobal;
  if (shared.__clipzenScheduler) return;
  shared.__clipzenScheduler = setInterval(() => {void processDuePublications().catch(console.error);}, 15000);
  shared.__clipzenScheduler.unref();
  void processDuePublications().catch(console.error);
}
