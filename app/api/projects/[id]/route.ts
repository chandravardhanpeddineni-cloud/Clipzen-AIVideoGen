import {withMemberRoute} from '../../../../src/auth/server';
import {NextResponse} from 'next/server';
import {deleteProject, getProject, updateProject} from '../../../../src/projects/store';
import {body, failure} from '../../../../src/projects/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Context = {params: Promise<{id: string}>};
export async function GET(request: Request, {params}: Context) {
  return withMemberRoute(request, async () => {
  try {return NextResponse.json(await getProject((await params).id));}
  catch (error) {return failure(error);}

  });
}
export async function PATCH(request: Request, {params}: Context) {
  return withMemberRoute(request, async () => {
  try {return NextResponse.json(await updateProject((await params).id, await body(request)));}
  catch (error) {return failure(error);}

  });
}
export async function DELETE(request: Request, {params}: Context) {
  return withMemberRoute(request, async () => {
  try {return NextResponse.json(await deleteProject((await params).id));}
  catch (error) {return failure(error);}

  });
}
