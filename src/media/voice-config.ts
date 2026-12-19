import type {VoiceKey} from '../projects/types';

export const DEFAULT_APP_VOICE_ID = 'TX3LPaxmHKxFdv7VOQHJ';

// Dashboard voice choices resolve to the API-compatible premade Liam voice.
// Keep the optional override for deployments that configure another voice.
export function appVoiceId(_voiceKey: VoiceKey) {
  return process.env.ELEVENLABS_LIAM_VOICE_ID?.trim() || DEFAULT_APP_VOICE_ID;
}
