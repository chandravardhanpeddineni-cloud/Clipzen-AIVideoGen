'use client';

import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect, useState} from 'react';
import type {PlanningJob} from '../planning/types';

export function PlanningStatus({jobId, projectId}: {jobId: string; projectId: string}) {
  const router = useRouter();
  const [job, setJob] = useState<PlanningJob | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const response = await fetch('/api/jobs/' + encodeURIComponent(jobId), {cache: 'no-store'});
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not load planning status.');
        if (stopped) return;
        const current = data as PlanningJob;
        if (current.projectId !== projectId) throw new Error('This job belongs to another project.');
        setJob(current); setError('');
        if (current.status === 'ready') {router.replace('/projects/' + projectId + '/review'); return;}
        if (current.status === 'failed' || current.status === 'cancelled') return;
      } catch (err) {if (!stopped) setError(err instanceof Error ? err.message : 'Could not load planning status.');}
      if (!stopped) timer = setTimeout(poll, 4000);
    }
    void poll();
    return () => {stopped = true; clearTimeout(timer);};
  }, [jobId, projectId, router]);
  const failed = job?.status === 'failed' || job?.status === 'cancelled';
  return <section className="editor-page"><p className="eyebrow">Storyboard planning</p><h1>{failed ? 'Planning stopped' : 'Creating your storyboard'}</h1>
    <div className="planning-panel" aria-live="polite">
      <h2>{job?.phase ?? 'Checking planning status'}</h2>
      <p>{error || job?.error?.message || (failed ? 'Return to your draft to try again.' : 'Your draft is saved. You can leave this page and return from the dashboard.')}</p>
      <div className="form-actions">
        {failed && <Link className="button primary" href={'/projects/' + projectId}>Edit draft and retry</Link>}
        <Link className="button secondary" href="/dashboard">Back to dashboard</Link>
      </div>
    </div>
  </section>;
}
