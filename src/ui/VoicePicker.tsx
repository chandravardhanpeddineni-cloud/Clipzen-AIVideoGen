'use client';

import {useEffect, useRef, useState} from 'react';
import type {VoiceKey} from '../projects/types';

const voices: {key: VoiceKey; label: string}[] = [
  {key: 'indian-female', label: 'Indian English · Female'},
  {key: 'indian-male', label: 'Indian English · Male'},
];
export function VoicePicker({value, onChange}: {value: VoiceKey; onChange: (voice: VoiceKey) => void}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const urls = useRef<Partial<Record<VoiceKey, string>>>({});
  const [playing, setPlaying] = useState<VoiceKey | null>(null);
  const [loading, setLoading] = useState<VoiceKey | null>(null);
  const [error, setError] = useState('');
  useEffect(() => () => {
    audio.current?.pause();
    Object.values(urls.current).forEach(url => URL.revokeObjectURL(url));
  }, []);
  async function preview(key: VoiceKey) {
    setError('');
    if (playing === key) {audio.current?.pause(); setPlaying(null); return;}
    audio.current?.pause(); setPlaying(null);
    setLoading(key);
    try {
      let url = urls.current[key];
      if (!url) {
        const response = await fetch('/api/voices/preview', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({voiceKey: key})});
        if (!response.ok) throw new Error('Voice preview is unavailable. You can still select this voice.');
        url = URL.createObjectURL(await response.blob());
        urls.current[key] = url;
      }
      const player = new Audio(url);
      audio.current = player;
      player.onended = () => setPlaying(null);
      await player.play();
      setPlaying(key);
    } catch (err) {setError(err instanceof Error ? err.message : 'Voice preview is unavailable.');}
    finally {setLoading(null);}
  }
  return <fieldset className="voice-picker"><legend>Narration voice</legend>
    <p className="field-description">Choose the voice for your video. Preview a sample before selecting.</p>
    <div className="voice-options">{voices.map(voice => <div className={'voice-option' + (value === voice.key ? ' selected' : '')} key={voice.key}>
      <label><input type="radio" name="voice" value={voice.key} checked={value === voice.key} onChange={() => onChange(voice.key)}/><span>{voice.label}</span></label>
      <button type="button" className="sample-button" disabled={loading !== null} onClick={() => preview(voice.key)} aria-label={(playing === voice.key ? 'Pause ' : 'Preview ') + voice.label}>
        {loading === voice.key ? 'Loading…' : playing === voice.key ? 'Ⅱ Pause' : '▶ Preview'}
      </button>
    </div>)}</div>
    {error && <p className="form-error" role="alert">{error}</p>}
  </fieldset>;
}
