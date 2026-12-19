import {withMemberRoute} from '../../../src/auth/server';
import {NextResponse} from 'next/server';
import {createProject, listProjects} from '../../../src/projects/store';
import {body, failure} from '../../../src/projects/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  return withMemberRoute(request, async () => {
  try {
    const params = new URL(request.url).searchParams;
    const limit = params.has('limit') ? Number(params.get('limit')) : 20;
    return NextResponse.json(await listProjects(params.get('cursor'), limit));
  } catch (error) {return failure(error);}

  });
}
export async function POST(request: Request) {
  return withMemberRoute(request, async () => {
  try {return NextResponse.json(await createProject(await body(request)), {status: 201});}
  catch (error) {return failure(error);}

  });
}
