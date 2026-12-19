import {withMemberRoute} from '../../../../../src/auth/server';
import {NextResponse} from 'next/server';
import {saveCaptions, workflowBundle, ProjectError} from '../../../../../src/projects/store';
import {body, failure} from '../../../../../src/projects/http';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
  return withMemberRoute(request, async () => {
  try {
    const {track} = await workflowBundle((await params).id);
    if (!track) throw new ProjectError(404, 'NOT_FOUND', 'No captions available.');
    return NextResponse.json(track);
  } catch (error) {return failure(error);}

  });
}
export async function PUT(request: Request, {params}: {params: Promise<{id: string}>}) {
  return withMemberRoute(request, async () => {
  try {return NextResponse.json(await saveCaptions((await params).id, await body(request)));} catch (error) {return failure(error);}

  });
}
