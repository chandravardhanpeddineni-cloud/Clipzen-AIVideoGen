import {withMemberRoute} from '../../../../src/auth/server';
import {NextResponse} from 'next/server';
import {getPublishJob} from '../../../../src/workflow/publishing-store';
import {failure} from '../../../../src/projects/http';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
  return withMemberRoute(request, async () => {
  try {return NextResponse.json(await getPublishJob((await params).id));} catch (error) {return failure(error);}

  }, true);
}
