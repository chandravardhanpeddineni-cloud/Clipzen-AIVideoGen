import {NextResponse} from 'next/server';
import {body, failure} from '../../../../src/projects/http';
import {withMemberRoute} from '../../../../src/auth/server';

export const runtime = 'nodejs';
const samples = new Map<string, ArrayBuffer>();
export async function POST(request: Request) {
  return withMemberRoute(request, async () => {
  try {
    const {voiceKey} = await body(request);
    if (voiceKey !== 'indian-male' && voiceKey !== 'indian-female') {
      return NextResponse.json({message: 'Choose a valid voice.'}, {status: 400});
    }
    const key = process.env.ELEVENLABS_API_KEY;
    const voice = voiceKey === 'indian-male' ? process.env.ELEVENLABS_VIRAJ_VOICE_ID : process.env.ELEVENLABS_MONICA_VOICE_ID;
    if (!key || !voice) return NextResponse.json({message: 'Voice preview is not configured.'}, {status: 503});
    const cacheKey = voiceKey + ':' + voice;
    let audio = samples.get(cacheKey);
    if (!audio) {
      const response = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(voice), {
        method: 'POST', signal: AbortSignal.timeout(30000),
        headers: {'Content-Type': 'application/json', 'xi-api-key': key, Accept: 'audio/mpeg'},
        body: JSON.stringify({text: 'Welcome to Clipzen. In this video, we will explore a new idea, one clear step at a time.', model_id: 'eleven_multilingual_v2'}),
      });
      if (!response.ok) return NextResponse.json({message: 'Voice preview is currently unavailable.'}, {status: 503});
      audio = await response.arrayBuffer();
      samples.set(cacheKey, audio);
    }
    return new Response(audio, {headers: {'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store'}});
  } catch (error) {return failure(error);}
  });
}
