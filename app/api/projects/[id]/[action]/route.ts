import {withMemberRoute} from '../../../../../src/auth/server';
import {after, NextResponse} from 'next/server';
import {approveVersion, enqueueWork, restoreVersion, saveVisualVersion, ProjectError} from '../../../../../src/projects/store';
import {body, failure} from '../../../../../src/projects/http';
import {dispatchJob} from '../../../../../src/workflow/dispatch';

export const runtime = 'nodejs';
export const maxDuration = 3600;
export async function POST(request: Request, {params}: {params: Promise<{id: string; action: string}>}) {
  return withMemberRoute(request, async () => {
  try {
    const {id, action} = await params, input = await body(request);
    if (action === 'approve') return NextResponse.json(await approveVersion(id, input.versionId, input.expectedRevision));
    if (action === 'restore') return NextResponse.json(await restoreVersion(id, input.versionId, input.expectedRevision), {status: 201});
    if (action === 'visual') return NextResponse.json(await saveVisualVersion(id, input), {status: 201});
    const kind = action === 'revise' ? 'revision' : action === 'narration' || action === 'render' ? action : null;
    if (!kind) throw new ProjectError(404, 'NOT_FOUND', 'Action not found.');
    const job = await enqueueWork(id, kind, input);
    if (job.status === 'queued') after(() => dispatchJob(job.jobId));
    return NextResponse.json(job, {status: 202});
  } catch (error) {return failure(error);}

  });
}
