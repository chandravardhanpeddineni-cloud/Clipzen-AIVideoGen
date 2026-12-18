import {NextResponse} from 'next/server';
import {getVideo} from '../../../../src/projects/store';
import {failure} from '../../../../src/projects/http';
export const dynamic = 'force-dynamic';
export async function GET(_request: Request, {params}: {params: Promise<{id: string}>}) {
  try {
    const {file: _file, ...video} = await getVideo((await params).id);
    return NextResponse.json({...video, playbackUrl: '/api/videos/' + video.id + '/media'});
  } catch (error) {return failure(error);}
}
