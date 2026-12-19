import {withMemberRoute} from '../../../../../src/auth/server';
import {NextResponse} from 'next/server';
import {cancelPublishJob} from '../../../../../src/workflow/publishing-store';
import {failure} from '../../../../../src/projects/http';
export async function POST(request: Request, {params}: {params: Promise<{id: string}>}) {
  return withMemberRoute(request, async () => {
  try {return NextResponse.json(await cancelPublishJob((await params).id));} catch (error) {return failure(error);}

  }, true);
}
