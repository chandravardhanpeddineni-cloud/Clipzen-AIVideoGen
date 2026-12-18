'use client';

import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useCallback, useEffect, useRef, useState, type FormEvent} from 'react';
import type {Project, VoiceKey} from '../projects/types';
import type {JobRef} from '../planning/types';
import {VoicePicker} from './VoicePicker';

type Fields = {title: string; topic: string; notes: string; sourceUrl: string; voiceKey: VoiceKey};
const clean = (fields: Fields): Fields => ({...fields, title: fields.title.trim(), topic: fields.topic.trim(), notes: fields.notes.trim(), sourceUrl: fields.sourceUrl.trim()});
function valid(fields: Fields) {
  if (fields.topic.length < 3 || !/[\p{L}\p{N}]/u.test(fields.topic) || !fields.title) return false;
  if (fields.sourceUrl) {
    try {return ['http:', 'https:'].includes(new URL(fields.sourceUrl).protocol);} catch {return false;}
  }
  return true;
}
export function DraftForm({project, defaultVoice = 'indian-female'}: {project?: Project; defaultVoice?: VoiceKey}) {
  const router = useRouter();
  const [fields, setFields] = useState<Fields>({title: project?.title ?? '', topic: project?.topic ?? '', notes: project?.notes ?? '', sourceUrl: project?.sourceUrl ?? '', voiceKey: project?.voiceKey ?? defaultVoice});
  const latest = useRef(fields);
  latest.current = fields;
  const savedProject = useRef<Project | null>(project ?? null);
  const savedFingerprint = useRef(project ? JSON.stringify(clean(fields)) : '');
  const createKey = useRef<{fingerprint: string; key: string} | null>(null);
  const queue = useRef<Promise<Project | null>>(Promise.resolve(project ?? null));
  const [saveState, setSaveState] = useState('Changes save automatically');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  const planningKey = useRef<string | null>(null);
  const change = <K extends keyof Fields>(key: K, value: Fields[K]) => {
    setFields(previous => ({...previous, [key]: value}));
    setSaveState('Unsaved changes');
  };

  const persist = useCallback((explicit: boolean): Promise<Project | null> => {
    const operation = queue.current.catch(() => null).then(async () => {
      const raw = clean(latest.current);
      const data = {...raw, title: project ? raw.title : raw.topic};
      if (!valid(data)) {
        if (explicit) throw new Error('Enter a topic of at least 3 characters and a valid HTTP or HTTPS source link if provided.');
        return savedProject.current;
      }
      const fingerprint = JSON.stringify(data);
      if (fingerprint === savedFingerprint.current && savedProject.current) return savedProject.current;
      setSaveState('Saving…');
      const current = savedProject.current;
      if (!createKey.current || createKey.current.fingerprint !== fingerprint) createKey.current = {fingerprint, key: crypto.randomUUID()};
      const response = await fetch(current ? '/api/projects/' + current.id : '/api/projects', {
        method: current ? 'PATCH' : 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(current ? {expectedRevision: current.revision, changes: {...data, sourceUrl: data.sourceUrl || null}}
          : {topic: data.topic, notes: data.notes, sourceUrl: data.sourceUrl || null, voiceKey: data.voiceKey, requestKey: createKey.current.key}),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) setConflict(true);
        throw new Error(result.message || 'Could not save the draft.');
      }
      savedProject.current = result as Project;
      savedFingerprint.current = fingerprint;
      setSaveState('Draft saved');
      return result as Project;
    }).catch(err => {setSaveState('Save failed'); throw err;});
    queue.current = operation;
    return operation;
  }, [project]);

  useEffect(() => {
    const autosave = () => {void persist(false).catch(() => undefined);};
    const timer = window.setInterval(autosave, 30000);
    window.addEventListener('blur', autosave);
    return () => {window.clearInterval(timer); window.removeEventListener('blur', autosave);};
  }, [persist]);

  async function submit(generate: boolean) {
    if (busy) return;
    setBusy(true); setError(''); setConflict(false);
    try {
      const current = await persist(true);
      if (!current) throw new Error('Save the draft before continuing.');
      if (generate) {
        planningKey.current ??= crypto.randomUUID();
        const response = await fetch('/api/projects/' + current.id + '/generate', {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({expectedRevision: current.revision, requestKey: planningKey.current}),
        });
        const result = await response.json();
        if (!response.ok) {setConflict(response.status === 409); throw new Error(result.message || 'Could not start planning.');}
        const job = result as JobRef;
        router.push('/projects/' + current.id + '/planning?job=' + encodeURIComponent(job.jobId));
      } else if (!project) router.push('/projects/' + current.id);
      else setSaveState('Draft saved');
    } catch (err) {setError(err instanceof Error ? err.message : 'Could not save the draft.');}
    finally {setBusy(false);}
  }
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); void submit(true);
  }
  return <form className="draft-form" onSubmit={onSubmit}>
    <fieldset className="form-fields" disabled={busy}>
      {project && <label>Project title<input value={fields.title} onChange={e => change('title', e.target.value)} required maxLength={200}/></label>}
      <label>What’s your video about?<textarea value={fields.topic} onChange={e => change('topic', e.target.value)} required minLength={3} maxLength={200} rows={3} placeholder="How the water cycle works"/></label>
      <label>Notes <span className="field-hint">Optional</span><textarea value={fields.notes} onChange={e => change('notes', e.target.value)} maxLength={5000} rows={4} placeholder="Add details you want to cover"/></label>
      <label>Source link <span className="field-hint">Optional</span><input type="url" value={fields.sourceUrl} onChange={e => change('sourceUrl', e.target.value)} maxLength={2048} placeholder="https://"/></label>
      <p className="field-description">Source links are passed to the planner as context. Their contents are not fetched.</p>
      <VoicePicker value={fields.voiceKey} onChange={voice => change('voiceKey', voice)}/>
    </fieldset>
    {error && <p className="form-error" role="alert">{error} {conflict && <button type="button" className="text-button" onClick={() => window.location.reload()}>Reload saved draft</button>}</p>}
    <p className="save-indicator" role="status">{saveState}</p>
    <div className="form-actions"><button className="button primary" disabled={busy} type="submit">{busy ? 'Working…' : 'Generate storyboard'}</button>
      <button className="button secondary" disabled={busy} type="button" onClick={() => void submit(false)}>Save draft</button>
      <Link className="button secondary" href="/dashboard" onClick={event => {
        event.preventDefault();
        void persist(Boolean(savedProject.current || latest.current.topic.trim())).then(() => router.push('/dashboard')).catch(err => setError(err instanceof Error ? err.message : 'Could not save the draft.'));
      }}>Back to dashboard</Link></div>
  </form>;
}
