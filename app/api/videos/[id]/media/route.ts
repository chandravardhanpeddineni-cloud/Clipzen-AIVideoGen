import {withMemberRoute} from '../../../../../src/auth/server';
import {getVideo} from '../../../../../src/projects/store';
import {failure} from '../../../../../src/projects/http';
import {videoMediaResponse} from '../../../../../src/media/r2';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
  return withMemberRoute(request, async () => {
  try {
    const video = await getVideo((await params).id);
    const response = await videoMediaResponse(request, video.id);
    if (new URL(request.url).searchParams.has('download')) response.headers.set('Content-Disposition', 'attachment; filename="' + video.id + '.mp4"');
    return response;
  } catch (error) {return failure(error);}

  });
}
