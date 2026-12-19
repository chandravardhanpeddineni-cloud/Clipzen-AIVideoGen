import {withPageMember} from '../../../src/auth/server';
import {notFound, redirect} from 'next/navigation';
import {getProject, getPlanningJob, ProjectError} from '../../../src/projects/store';
import {DraftForm} from '../../../src/ui/DraftForm';

export const dynamic = 'force-dynamic';
export default async function ProjectPage({params}: {params: Promise<{id: string}>}) {
  return withPageMember(async () => {
  let project;
  try {project = await getProject((await params).id);}
  catch (error) {if (error instanceof ProjectError && error.status === 404) notFound(); throw error;}
  if (project.activeJobId) {
    const job = await getPlanningJob(project.activeJobId);
    if (job.kind === 'render') redirect('/projects/' + project.id + '/render?job=' + job.id);
    if (job.kind === 'plan') redirect('/projects/' + project.id + '/planning');
    redirect('/projects/' + project.id + '/review');
  }
  if (project.status === 'completed') redirect('/projects/' + project.id + '/preview');
  if (project.status === 'failed') redirect('/projects/' + project.id + '/render');
  if (project.currentVersionId) redirect('/projects/' + project.id + '/review');
  return <section className="editor-page"><p className="eyebrow">Draft project</p><h1>{project.title}</h1>
    <p className="subtle">Edit your saved idea and notes.</p><DraftForm key={project.id} project={project}/>
  </section>;

  });
}
