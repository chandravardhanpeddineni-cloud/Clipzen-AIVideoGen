import {getPlanningJob, recoverStaleJob, runPlanningJob} from '../projects/store';
import {generatePlan} from '../planning/gemini';
import {runWorkflowJob, stopWorker} from './runner';

export async function dispatchJob(id: string) {
  const job = await getPlanningJob(id);
  if (job.kind === 'plan') await runPlanningJob(id, generatePlan);
  else await runWorkflowJob(id);
}
export async function getJobForPolling(id: string) {
  const before = await getPlanningJob(id);
  const recovered = await recoverStaleJob(id);
  if (recovered.attempt > before.attempt) stopWorker(id, before.attempt);
  return recovered;
}
