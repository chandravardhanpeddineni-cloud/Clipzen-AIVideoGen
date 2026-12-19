import {withPageMember} from '../../src/auth/server';
import Link from 'next/link';
import {CinemaWave} from '../../src/ui/CinemaWave';
import {Icon} from '../../src/ui/Icons';
import {listProjects} from '../../src/projects/store';
import {ProjectLibrary} from '../../src/ui/ProjectLibrary';
import type {ProjectPage} from '../../src/projects/types';

export const dynamic = 'force-dynamic';
export default async function Dashboard() {
  return withPageMember(async () => {
  let page: ProjectPage | null = null;
  try {page = await listProjects();} catch (error) {console.error('Could not load project library', error);}
  return <>
    <div className="page-heading"><div><p className="eyebrow">Creative workspace</p><h1>Dashboard</h1><p className="subtle">Your video projects, all in one place.</p></div>
      <Link href="/projects/new" className="button primary"><Icon name="plus"/> Create video</Link>
    </div>
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy"><span className="hero-tag"><i/> Clipzen Studio</span>
        <h2 id="hero-title">From idea to<br/>visual story.</h2>
        <p>Turn a topic into a narrated, animated explainer video in one focused workspace.</p>
        <Link href="/projects/new" className="button primary">Start a video <Icon name="arrow"/></Link>
      </div>
      <div className="hero-art"><CinemaWave/><span className="art-caption">MOTION STUDY / 001</span></div>
    </section>
    <ProjectLibrary initial={page}/>
  </>;

  });
}
