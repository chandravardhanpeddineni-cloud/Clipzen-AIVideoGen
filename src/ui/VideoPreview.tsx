'use client';

import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useState} from 'react';
import type {Project} from '../projects/types';
import type {CaptionTrack, Video} from '../workflow/types';
import {JobProgress} from './WorkflowActions';

export function VideoPreview({project, video, track}: {project: Project; video: Video; track: CaptionTrack | null}) {
  const router = useRouter();
  const [entries, setEntries] = useState(track?.entries ?? []);
  const [revision, setRevision] = useState(track?.revision ?? 0);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [job, setJob] = useState<string | null>(null);
  async function save() {
    if (!track) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/projects/' + project.id + '/captions', {method: 'PUT', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({trackId: track.id, expectedRevision: revision, entries})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not save captions.');
      setRevision(data.revision); setEntries(data.entries); setMessage('Captions saved. Render again to update the MP4.');
      router.refresh();
    } catch (err) {setError(err instanceof Error ? err.message : 'Could not save captions.');}
    finally {setBusy(false);}
  }
  async function rerender() {
    if (!track || video.versionId !== project.currentVersionId) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/projects/' + project.id + '/render', {method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({expectedRevision: project.revision, requestKey: crypto.randomUUID(),
          work: {versionId: video.versionId, voiceoverId: video.voiceoverId, trackId: track.id, captionRevision: revision}})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not render video.');
      setJob(data.jobId); router.push('/projects/' + project.id + '/render?job=' + data.jobId);
    } catch (err) {setError(err instanceof Error ? err.message : 'Could not render video.');}
    finally {setBusy(false);}
  }
  return <section className="review-page"><p className="eyebrow">Preview and export</p><h1>{project.title}</h1>
    <p className="subtle">Vertical video · 1080 × 1920 · 30 fps</p>
    <div className="preview-layout"><div><video className="video-player" controls playsInline preload="metadata" src={'/api/videos/' + video.id + '/media'}>
      Video playback is unavailable.</video>
      <div className="form-actions review-toolbar"><a className="button primary" href={'/api/videos/' + video.id + '/media?download=1'}>Download MP4</a>
        <a className="button secondary" href={'/api/captions/' + video.trackId + '/export?format=srt&revision=' + video.captionRevision}>SRT</a>
        <a className="button secondary" href={'/api/captions/' + video.trackId + '/export?format=vtt&revision=' + video.captionRevision}>VTT</a></div>
    </div><div className="planning-panel caption-panel"><h2>Caption editor</h2><p>Text and timing changes are saved as a new caption revision. The existing MP4 stays unchanged.</p>
      {track && <><div className="caption-list">{entries.map((entry, index) => <div className="caption-row" key={entry.id}>
        <span className="eyebrow">Caption {index + 1}</span>
        <label>Text<textarea rows={2} value={entry.text} onChange={e => setEntries(all => all.map((c, i) => i === index ? {...c, text: e.target.value} : c))}/></label>
        <div className="timing-fields">{(['startMs', 'endMs'] as const).map(key => <label key={key}>{key === 'startMs' ? 'Start (ms)' : 'End (ms)'}
          <input type="number" min={0} value={entry[key]} onChange={e => setEntries(all => all.map((c, i) => i === index ? {...c, [key]: Number(e.target.value)} : c))}/></label>)}</div>
      </div>)}</div><div className="form-actions"><button className="button secondary" disabled={busy} onClick={() => void save()}>Save captions</button>
        <button className="button primary" disabled={busy || Boolean(project.activeJobId) || video.versionId !== project.currentVersionId} onClick={() => void rerender()}>Render saved captions</button></div></>}
      {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}
    </div></div>
    {job && <JobProgress id={job} projectId={project.id}/>}
    <div className="form-actions review-toolbar"><Link className="button secondary" href={'/projects/' + project.id + '/review'}>Storyboard</Link>
      <Link className="button secondary" href="/dashboard">Dashboard</Link></div>
  </section>;
}
