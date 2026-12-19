import {withMemberRoute} from '../../../../../src/auth/server';
import {after, NextResponse} from 'next/server';
import {cancelWork, ProjectError} from '../../../../../src/projects/store';
import {failure} from '../../../../../src/projects/http';
import {stopWorker} from '../../../../../src/workflow/runner';
import {retryJob} from '../../../../../src/workflow/retry';
import {dispatchJob} from '../../../../../src/workflow/dispatch';
export const runtime = 'nodejs';
export const maxDuration = 3600;
export async function POST(request: Request, {params}: {params: Promise<{id: string; action: string}>}) {
  return withMemberRoute(request, async () => {
  try {
    const {id, action} = await params;
    if (action === 'cancel') {const job = await cancelWork(id); stopWorker(id); return NextResponse.json(job);}
    if (action === 'retry') {const job = await retryJob(id); after(() => dispatchJob(job.jobId)); return NextResponse.json(job, {status: 202});}
    throw new ProjectError(404, 'NOT_FOUND', 'Action not found.');
  } catch (error) {return failure(error);}

  });
}
