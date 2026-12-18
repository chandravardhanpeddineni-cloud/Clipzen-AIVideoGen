import {getPlanningJob, recoverPlanningJob, runPlanningJob} from '../projects/store';
import {generatePlan} from '../planning/gemini';
import {runWorkflowJob} from './runner';

export async function dispatchJob(id: string) {
  const job = await getPlanningJob(id);
  if (job.kind === 'plan') await runPlanningJob(id, generatePlan);
  else await runWorkflowJob(id);
}
export async function getJobForPolling(id: string) {
  const job = await getPlanningJob(id);
  return job.kind === 'plan' ? recoverPlanningJob(id) : job;
}
