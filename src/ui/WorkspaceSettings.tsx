'use client';

import Link from 'next/link';
import {useState} from 'react';
import type {Preferences} from '../workflow/publishing-types';
import type {VoiceKey} from '../projects/types';

type Connection = {id: string; username: string; state: 'configured'} | null;
export function WorkspaceSettings({initial, connection, isAdmin}: {initial: Preferences; connection: Connection; isAdmin: boolean}) {
  const [voice, setVoice] = useState<VoiceKey>(initial.voiceKey);
  const [connected, setConnected] = useState(initial.instagramEnabled);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function save(changes: Partial<Preferences>) {
    setError(''); setMessage('');
    try {
      const response = await fetch('/api/preferences', {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(changes)});
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not save settings.');
      setVoice(result.voiceKey); setConnected(result.instagramEnabled); setMessage('Settings saved.');
    } catch (err) {setError(err instanceof Error ? err.message : 'Could not save settings.');}
  }
  return <section className="editor-page"><p className="eyebrow">Workspace</p><h1>Settings</h1>
    <div className="planning-panel"><h2>Your preferences</h2><p>Your default narration choice is saved to your account.</p>
      <label>Default narration voice<select value={voice} onChange={e => setVoice(e.target.value as VoiceKey)}>
        <option value="indian-female">Indian English · Female</option><option value="indian-male">Indian English · Male</option></select></label>
      <button className="button primary" onClick={() => void save({voiceKey: voice})}>Save preference</button>
    </div>
    {isAdmin && <div className="planning-panel"><h2>Instagram connection</h2>
      <p>{connection && connected ? connection.username + ' · Configured' : 'No active configured account.'}</p>
      <p>Account connection uses the workspace’s configured Instagram integration.</p>
      {connection && connected ? <button className="button secondary" onClick={() => void save({instagramEnabled: false})}>Disconnect</button>
        : connection ? <button className="button secondary" onClick={() => void save({instagramEnabled: true})}>Enable configured account</button>
        : <p>See the README for local configuration.</p>}
      <Link className="button secondary" href="/settings/activity">Publishing activity</Link>
    </div>}
    {message && <p role="status" className="form-success">{message}</p>}{error && <p role="alert" className="form-error">{error}</p>}
  </section>;
}
