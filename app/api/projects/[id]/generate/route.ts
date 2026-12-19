import {withMemberRoute} from '../../../../../src/auth/server';
import {after, NextResponse} from 'next/server';
import {enqueuePlanning, runPlanningJob} from '../../../../../src/projects/store';
import {body, failure} from '../../../../../src/projects/http';
import {generatePlan} from '../../../../../src/planning/gemini';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;
export async function POST(request: Request, {params}: {params: Promise<{id: string}>}) {
  return withMemberRoute(request, async () => {
  try {
    const job = await enqueuePlanning((await params).id, await body(request));
    if (job.status === 'queued') after(() => runPlanningJob(job.jobId, generatePlan));
    return NextResponse.json(job, {status: 202});
  } catch (error) {return failure(error);}

  });
}
