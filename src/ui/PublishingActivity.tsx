'use client';
import Link from 'next/link';
import {useEffect, useState} from 'react';
import type {PublishJob} from '../workflow/publishing-types';

export function PublishingActivity({initial}: {initial: PublishJob[]}) {
  const [jobs, setJobs] = useState(initial);
  const [error, setError] = useState('');
  async function refresh() {
    try {
      const response = await fetch('/api/publish-jobs', {cache: 'no-store'});
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not load activity.');
      setJobs(result.items); setError('');
    } catch (err) {setError(err instanceof Error ? err.message : 'Could not load activity.');}
  }
  useEffect(() => {const timer = setInterval(() => void refresh(), 15000); return () => clearInterval(timer);}, []);
  async function cancel(id: string) {
    const response = await fetch('/api/publish-jobs/' + id + '/cancel', {method: 'POST'});
    if (!response.ok) {setError('Could not cancel this publication.'); return;}
    await refresh();
  }
  return <section className="editor-page"><p className="eyebrow">Instagram</p><h1>Publishing activity</h1>
    {error && <p className="form-error" role="alert">{error}</p>}
    {!jobs.length && <div className="planning-panel"><h2>No publications yet</h2><p>Published and scheduled videos will appear here.</p></div>}
    {jobs.map(job => <article className="planning-panel" key={job.id}><h2>{job.username}</h2>
      <p>{job.status} · {job.scheduledAt ? new Date(job.scheduledAt).toLocaleString('en', {timeZone: job.timezone ?? 'UTC'}) + ' ' + job.timezone : 'Immediate'}</p>
      <p>{job.caption}</p>{job.error && <p className="form-error">{job.error}</p>}
      <div className="form-actions"><Link className="button secondary" href={'/projects/' + job.projectId + '/preview'}>Preview</Link>
        {['scheduled', 'queued'].includes(job.status) && <button className="button secondary" onClick={() => void cancel(job.id)}>Cancel schedule</button>}</div>
    </article>)}
    <Link className="button secondary" href="/settings">Settings</Link>
  </section>;
}
