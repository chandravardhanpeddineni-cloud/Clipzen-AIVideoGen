import type {Plan} from '../types';

export type PlanningJob = {
  id: string;
  projectId: string;
  kind: 'plan' | 'revision' | 'narration' | 'render';
  status: 'queued' | 'running' | 'ready' | 'failed' | 'cancelled';
  phase: string;
  progress: number | null;
  attempt: number;
  resultId: string | null;
  error: {code: string; message: string; retryable: boolean} | null;
  createdAt: string;
  updatedAt: string;
};
export type PlanningVersion = {id: string; projectId: string; versionNumber: number; plan: Plan; createdAt: string; parentVersionId?: string | null; instruction?: string; approvedAt?: string | null};
export type JobRef = {jobId: string; status: PlanningJob['status']; pollUrl: string};
