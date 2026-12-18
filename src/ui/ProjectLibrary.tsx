'use client';

import Link from 'next/link';
import {useEffect, useId, useRef, useState, type FormEvent} from 'react';
import type {Project, ProjectCard, ProjectPage} from '../projects/types';
import {Icon} from './Icons';

function Thumbnail() {
  const patternId = useId().replace(/:/g, '');
  return <div className="project-thumbnail" aria-hidden="true">
    <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" fill="none">
      <defs><pattern id={patternId} width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" stroke="#9fe6c5" strokeOpacity=".13"/></pattern></defs>
      <rect width="320" height="150" fill={`url(#${patternId})`}/>
      {Array.from({length: 9}, (_, i) => <path key={i} d={`M${70 + i * 7} ${53 - i * 3} L${160 + i * 7} ${91 - i * 3} L${248 + i * 7} ${47 - i * 3}`} stroke="#a7ebcb" strokeOpacity={.28 + i * .065} strokeWidth="1.4"/>)}
    </svg>
  </div>;
}
function dateLabel(value: string) {
  return new Intl.DateTimeFormat('en', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'}).format(new Date(value));
}
type Action = {kind: 'rename' | 'delete'; project: ProjectCard};

export function ProjectLibrary({initial}: {initial: ProjectPage | null}) {
  const [page, setPage] = useState<ProjectPage | null>(initial);
  const [action, setAction] = useState<Action | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dialogError, setDialogError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (action && element && !element.open) element.showModal();
    if (!action && element?.open) element.close();
  }, [action]);

  async function refresh(cursor?: string) {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/projects' + (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''), {cache: 'no-store'});
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not load projects.');
      const result = data as ProjectPage;
      setPage(previous => cursor && previous ? {items: [...previous.items, ...result.items], nextCursor: result.nextCursor} : result);
    } catch (err) {setError(err instanceof Error ? err.message : 'Could not load projects.');}
    finally {setBusy(false);}
  }
  function openAction(kind: Action['kind'], project: ProjectCard) {
    setName(project.title); setDialogError(''); setAction({kind, project});
  }
  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action || busy) return;
    setBusy(true); setDialogError('');
    try {
      const url = '/api/projects/' + action.project.id;
      let response: Response;
      if (action.kind === 'rename') {
        const current = await fetch(url, {cache: 'no-store'});
        const project = await current.json() as Project & {message?: string};
        if (!current.ok) throw new Error(project.message || 'Could not load draft.');
        response = await fetch(url, {method: 'PATCH', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({expectedRevision: project.revision, changes: {title: name.trim()}})});
      } else response = await fetch(url, {method: 'DELETE'});
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not update project.');
      setAction(null);
      await refresh();
    } catch (err) {setDialogError(err instanceof Error ? err.message : 'Could not update project.');}
    finally {setBusy(false);}
  }
  return <section className="projects-section" aria-labelledby="projects-title">
    <div className="section-heading"><div><p className="eyebrow">Library</p><h2 id="projects-title">Recent projects</h2></div></div>
    {error && <p role="alert" className="form-error">{error} <button className="text-button" onClick={() => refresh()} disabled={busy}>Retry</button></p>}
    {!page && !error && <div className="empty-state"><h3>Library unavailable</h3><p>Project storage could not be loaded.</p><button className="button secondary" onClick={() => refresh()} disabled={busy}>Retry</button></div>}
    {page?.items.length === 0 && <div className="empty-state">
      <div className="empty-icon"><Icon name="film" width="26" height="26"/></div>
      <h3>No projects yet</h3><p>Your videos and drafts will appear here when you create your first project.</p>
      <Link href="/projects/new" className="button secondary"><Icon name="plus"/> Create video</Link>
    </div>}
    {!!page?.items.length && <div className="project-grid">{page.items.map(project => <article className="project-card" key={project.id}>
      <Link href={'/projects/' + project.id} className="thumbnail-link" aria-label={'Open ' + project.title}><Thumbnail/></Link>
      <div className="project-card-body"><div className="card-top"><span className="status-chip"><i/> {project.status}</span>
        <details className="card-menu"><summary aria-label={'Actions for ' + project.title}>•••</summary><div className="menu-items">
          <button onClick={e => {e.currentTarget.closest('details')?.removeAttribute('open'); openAction('rename', project);}}>Rename</button>
          <button onClick={e => {e.currentTarget.closest('details')?.removeAttribute('open'); openAction('delete', project);}}>Delete</button>
        </div></details></div>
        <h3><Link href={'/projects/' + project.id}>{project.title}</Link></h3><p>Updated {dateLabel(project.updatedAt)}</p>
      </div>
    </article>)}</div>}
    {page?.nextCursor && <div className="load-more"><button className="button secondary" onClick={() => refresh(page.nextCursor!)} disabled={busy}>{busy ? 'Loading…' : 'Load more'}</button></div>}
    <dialog ref={dialog} className="action-dialog" onClose={() => setAction(null)} onCancel={() => setAction(null)}>
      {action && <form onSubmit={confirm}><h2>{action.kind === 'rename' ? 'Rename project' : 'Delete project?'}</h2>
        {action.kind === 'rename' ? <label>Project title<input required maxLength={200} value={name} onChange={e => setName(e.target.value)}/></label>
          : <p>“{action.project.title}” will be removed from your library.</p>}
        {dialogError && <p className="form-error" role="alert">{dialogError}</p>}
        <div className="form-actions"><button className={'button ' + (action.kind === 'delete' ? 'danger' : 'primary')} disabled={busy} type="submit">{busy ? 'Working…' : action.kind === 'rename' ? 'Save name' : 'Delete project'}</button>
          <button className="button secondary" type="button" onClick={() => setAction(null)} disabled={busy}>Cancel</button></div>
      </form>}
    </dialog>
  </section>;
}
