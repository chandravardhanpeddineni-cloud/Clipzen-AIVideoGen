import {withMemberRoute} from '../../../../../src/auth/server';
import {getTrack, ProjectError} from '../../../../../src/projects/store';
import {failure} from '../../../../../src/projects/http';
import {exportCaptions} from '../../../../../src/media/narration';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
  return withMemberRoute(request, async () => {
  try {
    const query = new URL(request.url).searchParams, format = query.get('format') || 'srt';
    if (format !== 'srt' && format !== 'vtt') throw new ProjectError(400, 'INVALID_INPUT', 'Choose SRT or VTT.');
    const revision = query.has('revision') ? Number(query.get('revision')) : undefined;
    const track = await getTrack((await params).id, revision);
    return new Response(exportCaptions(track.entries, format), {headers: {
      'Content-Type': 'text/plain; charset=utf-8', 'Content-Disposition': 'attachment; filename="' + track.id + '.' + format + '"',
    }});
  } catch (error) {return failure(error);}

  });
}
