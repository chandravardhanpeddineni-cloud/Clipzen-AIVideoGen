'use client';

import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useCallback, useEffect, useRef, useState, type FormEvent} from 'react';
import type {Project} from '../projects/types';
import type {PlanningJob, PlanningVersion, JobRef} from '../planning/types';
import type {Voiceover} from '../workflow/types';
import {SceneAudio} from './SceneAudio';
import {StoryboardArt} from './StoryboardArt';
import {VisualSceneEditor} from './VisualSceneEditor';
import type {Illustration} from '../visuals/spec';

export function JobProgress({id, projectId}: {id: string; projectId: string}) {
  const router = useRouter();
  const [job, setJob] = useState<PlanningJob | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pollKey, setPollKey] = useState(0);
  useEffect(() => {
    let stopped = false, timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const response = await fetch('/api/jobs/' + id, {cache: 'no-store'});
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Could not load job.');
        if (stopped) return;
        const current = result as PlanningJob;
        setJob(current); setError('');
        if (current.status === 'ready') {
          if (current.kind === 'render') router.replace('/projects/' + projectId + '/preview');
          else router.refresh();
          return;
        }
        if (current.status === 'failed' || current.status === 'cancelled') {router.refresh(); return;}
      } catch (err) {if (!stopped) setError(err instanceof Error ? err.message : 'Could not load job.');}
      if (!stopped) timer = setTimeout(poll, 4000);
    }
    void poll();
    return () => {stopped = true; clearTimeout(timer);};
  }, [id, projectId, router, pollKey]);
  async function action(kind: 'cancel' | 'retry') {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/jobs/' + id + '/' + kind, {method: 'POST'});
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not update job.');
      if (kind === 'retry') {router.replace('/projects/' + projectId + '/render?job=' + data.jobId); router.refresh();}
      else {setJob(data); router.refresh();}
    } catch (err) {setError(err instanceof Error ? err.message : 'Could not update job.');}
    finally {setBusy(false);}
  }
  return <div className="planning-panel" aria-live="polite">
    <h2>{job?.phase ?? 'Checking job status'}</h2>
    {job?.progress != null && <progress max={1} value={job.progress}/>}
    <p>{error || job?.error?.message || 'You can leave this page and return from the dashboard.'}</p>
    <div className="form-actions">
      {job && ['queued', 'running'].includes(job.status) && <button className="button secondary" disabled={busy} onClick={() => void action('cancel')}>Cancel job</button>}
      {job?.status === 'failed' && job.kind === 'render' && <button className="button primary" disabled={busy} onClick={() => void action('retry')}>Retry render</button>}
      <Link className="button secondary" href="/dashboard">Dashboard</Link>
    </div>
  </div>;
}

export function StoryboardReview({project, versions, voice}: {project: Project; versions: PlanningVersion[]; voice: Voiceover | null}) {
  const router = useRouter();
  const current = versions.find(v => v.id === project.currentVersionId) ?? versions[0];
  const [instruction, setInstruction] = useState('');
  const [showScript, setShowScript] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [localJob, setLocalJob] = useState<string | null>(null);
  useEffect(() => {setLocalJob(null);}, [project.revision]);
  const post = useCallback(async (action: string, payload: object) => {
    const response = await fetch('/api/projects/' + project.id + '/' + action, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload)});
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Could not complete the action.');
    return data;
  }, [project.id]);
  async function work(action: 'revise' | 'narration' | 'render') {
    if (!current || busy) return;
    setBusy(true); setError('');
    try {
      let revision = project.revision;
      if (action === 'render' && project.approvedVersionId !== current.id) {
        const approved = await post('approve', {versionId: current.id, expectedRevision: revision}) as Project;
        revision = approved.revision;
      }
      const job = await post(action, {expectedRevision: revision, requestKey: crypto.randomUUID(),
        work: {versionId: current.id, ...(action === 'revise' ? {instruction: instruction.trim()} : {})}}) as JobRef;
      setLocalJob(job.jobId); setInstruction('');
      if (action === 'render') router.push('/projects/' + project.id + '/render?job=' + job.jobId);
      else router.refresh();
    } catch (err) {setError(err instanceof Error ? err.message : 'Action failed.');}
    finally {setBusy(false);}
  }
  async function restore(versionId: string) {
    setBusy(true); setError('');
    try {await post('restore', {versionId, expectedRevision: project.revision}); router.refresh();}
    catch (err) {setError(err instanceof Error ? err.message : 'Restore failed.');}
    finally {setBusy(false);}
  }
  async function saveVisual(sceneIndex: number, illustration: Illustration) {
    setBusy(true); setError('');
    try {
      await post('visual', {versionId: current.id, expectedRevision: project.revision, sceneIndex, illustration});
      router.refresh();
    } catch (err) {setError(err instanceof Error ? err.message : 'Could not save the visual.');}
    finally {setBusy(false);}
  }
  if (!current) return <p>No storyboard available.</p>;
  const active = project.activeJobId || localJob;
  const busyJob = Boolean(project.activeJobId);
  return <section className="review-page">
    <p className="eyebrow">Storyboard review</p><h1>{current.plan.title}</h1>
    <p className="subtle">Version {current.versionNumber} · {current.plan.scenes.length} scenes · approximately {Math.round(current.plan.scenes.reduce((sum, s) => sum + s.narration.split(/\s+/).length, 0) / 2.5)} seconds</p>
    {active && <JobProgress key={active} id={active} projectId={project.id}/>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="form-actions review-toolbar">
      <button className="button secondary" onClick={() => setShowScript(!showScript)}>{showScript ? 'Hide full script' : 'View full script'}</button>
      <button className="button secondary" disabled={busy || busyJob || Boolean(voice)} onClick={() => void work('narration')}>{voice ? 'Narration ready' : 'Generate narration preview'}</button>
    </div>
    {showScript && <div className="planning-panel">{current.plan.scenes.map((s, i) => <p key={i}>{s.narration}</p>)}</div>}
    <div className="scene-list">{current.plan.scenes.map((scene, i) => <article className="scene-card" key={i}>
      <p className="eyebrow">Scene {i + 1} · {scene.visual}</p><h2>{scene.title}</h2>
      <StoryboardArt scene={scene}/><p>{scene.narration}</p>
      <VisualSceneEditor key={current.id + '-' + i} scene={scene} disabled={busy || busyJob}
        onSave={illustration => saveVisual(i, illustration)}/>
      {voice?.scenes[i] && <SceneAudio voiceId={voice.id} index={i} scene={voice.scenes[i]}/>}
    </article>)}</div>
    <form className="planning-panel draft-form" onSubmit={(e: FormEvent) => {e.preventDefault(); void work('revise');}}>
      <label>Request a revision<textarea required maxLength={2000} value={instruction} onChange={e => setInstruction(e.target.value)} placeholder="Make the third scene easier to understand" rows={3}/></label>
      <button className="button secondary" type="submit" disabled={busy || busyJob}>Request revision</button>
    </form>
    <div className="planning-panel"><h2>Recent versions</h2>
      {versions.map(v => <div className="version-row" key={v.id}><span>Version {v.versionNumber}{v.id === current.id ? ' · Current' : ''}</span>
        {v.id !== current.id && <button className="button secondary" disabled={busy || busyJob} onClick={() => void restore(v.id)}>Restore</button>}</div>)}
    </div>
    <div className="form-actions review-toolbar"><button className="button primary" disabled={busy || busyJob} onClick={() => void work('render')}>Approve and generate video</button>
      <Link className="button secondary" href="/dashboard">Dashboard</Link></div>
  </section>;
}
