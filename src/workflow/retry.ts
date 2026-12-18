import {enqueueWork, enqueuePlanning, getProject, transaction, ProjectError} from '../projects/store';
import {randomUUID} from 'node:crypto';

export async function retryJob(id: string) {
  const old = await transaction(store => {
    const job = store.jobs?.find(j => j.id === id);
    if (!job) throw new ProjectError(404, 'NOT_FOUND', 'Job not found.');
    if (job.status !== 'failed') throw new ProjectError(409, 'STATE_CONFLICT', 'Only failed jobs can be retried.');
    return {result: {...job}};
  });
  const project = await getProject(old.projectId);
  const requestKey = randomUUID();
  if (old.kind === 'plan') return enqueuePlanning(project.id, {expectedRevision: project.revision, requestKey});
  return enqueueWork(project.id, old.kind, {expectedRevision: project.revision, requestKey, work: old.input});
}
