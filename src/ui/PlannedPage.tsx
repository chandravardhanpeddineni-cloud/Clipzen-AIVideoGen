import Link from 'next/link';
import {Icon} from './Icons';

export function PlannedPage({title, description}: {title: string; description: string}) {
  return <section className="planned-page">
    <p className="eyebrow">Workspace</p><h1>{title}</h1>
    <p className="subtle">{description}</p>
    <div className="empty-state"><div className="empty-icon"><Icon name="layers"/></div>
      <h2>Coming in a later feature</h2>
      <p>This screen is part of the approved design and has not been implemented yet.</p>
      <Link href="/dashboard" className="button secondary">Back to dashboard</Link>
    </div>
  </section>;
}
