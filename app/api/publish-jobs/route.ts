import {after, NextResponse} from 'next/server';
import {createPublishJob, listPublishJobs} from '../../../src/workflow/publishing-store';
import {processDuePublications} from '../../../src/workflow/instagram';
import {body, failure} from '../../../src/projects/http';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 360;
export async function GET() {
  try {return NextResponse.json({items: await listPublishJobs()});} catch (error) {return failure(error);}
}
export async function POST(request: Request) {
  try {
    const job = await createPublishJob(await body(request));
    if (job.status === 'queued') after(processDuePublications);
    return NextResponse.json(job, {status: 202});
  } catch (error) {return failure(error);}
}
