'use client';

import Link from 'next/link';
import {useState, type FormEvent} from 'react';

export function PublishForm({videoId, projectId, username}: {videoId: string; projectId: string; username: string | null}) {
  const [caption, setCaption] = useState('');
  const [schedule, setSchedule] = useState(false);
  const [time, setTime] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setMessage(''); setBusy(true);
    try {
      const scheduledAt = schedule ? new Date(time).toISOString() : null;
      const response = await fetch('/api/publish-jobs', {method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({videoId, caption, scheduledAt, timezone: schedule ? timezone : null, confirmed, requestKey: crypto.randomUUID()})});
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not create publish job.');
      setMessage(schedule ? 'Publication scheduled.' : 'Publication queued.'); setConfirmed(false);
    } catch (err) {setError(err instanceof Error ? err.message : 'Could not create publish job.');}
    finally {setBusy(false);}
  }
  return <section className="editor-page"><p className="eyebrow">Distribution</p><h1>Publish to Instagram</h1>
    <form className="draft-form" onSubmit={submit}>
      <p>Destination · {username || 'No configured account'}</p>
      {!username && <Link className="button secondary" href="/settings">Open connection settings</Link>}
      <label>Post caption<textarea value={caption} maxLength={2200} rows={5} onChange={e => setCaption(e.target.value)}/></label>
      <label>Publish time<select value={schedule ? 'later' : 'now'} onChange={e => setSchedule(e.target.value === 'later')}>
        <option value="now">Now</option><option value="later">Schedule</option></select></label>
      {schedule && <label>Local date and time · {timezone}<input required type="datetime-local" value={time} onChange={e => setTime(e.target.value)}/></label>}
      <label className="check-label"><input type="checkbox" required checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/> I confirm this video and destination.</label>
      <button className="button primary" disabled={!username || busy} type="submit">{schedule ? 'Schedule publication' : 'Publish now'}</button>
      {message && <p className="form-success" role="status">{message} <Link href="/settings/activity">View activity</Link></p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <Link className="button secondary" href={'/projects/' + projectId + '/preview'}>Back to preview</Link>
    </form>
  </section>;
}
