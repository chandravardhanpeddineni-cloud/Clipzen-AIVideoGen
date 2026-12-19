import {withMemberRoute} from '../../../../src/auth/server';
import {after, NextResponse} from 'next/server';
import {failure} from '../../../../src/projects/http';
import {dispatchJob, getJobForPolling} from '../../../../src/workflow/dispatch';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 3600;
export async function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
  return withMemberRoute(request, async () => {
  try {
    const job = await getJobForPolling((await params).id);
    if (job.status === 'queued') after(() => dispatchJob(job.id));
    return NextResponse.json(job);
  } catch (error) {return failure(error);}

  });
}
