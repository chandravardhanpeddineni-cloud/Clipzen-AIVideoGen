import {withMemberRoute} from '../../../../../../src/auth/server';
import {join} from 'node:path';
import {getVoiceover, ProjectError} from '../../../../../../src/projects/store';
import {failure} from '../../../../../../src/projects/http';
import {audioRoot} from '../../../../../../src/media/narration';
import {mediaResponse} from '../../../../../../src/media/response';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, {params}: {params: Promise<{id: string; scene: string}>}) {
  return withMemberRoute(request, async () => {
  try {
    const {id, scene} = await params, voice = await getVoiceover(id), index = Number(scene);
    if (!/^\d+$/.test(scene) || !voice.scenes[index]) throw new ProjectError(404, 'NOT_FOUND', 'Scene not found.');
    return await mediaResponse(request, join(audioRoot(), voice.scenes[index].audio), 'audio/mpeg');
  } catch (error) {return failure(error);}

  });
}
