import {withPageMember} from '../../../../src/auth/server';
import {notFound, redirect} from 'next/navigation';
import {getPlanningJob, latestProjectJob, ProjectError} from '../../../../src/projects/store';
import {JobProgress} from '../../../../src/ui/WorkflowActions';
export const dynamic = 'force-dynamic';
export default async function RenderPage({params, searchParams}: {params: Promise<{id: string}>; searchParams: Promise<{job?: string}>}) {
  return withPageMember(async () => {
  const {id} = await params;
  try {
    const requested = (await searchParams).job;
    const job = requested ? await getPlanningJob(requested) : await latestProjectJob(id, 'render');
    if (!job || job.projectId !== id || job.kind !== 'render') redirect('/projects/' + id);
    if (job.status === 'ready') redirect('/projects/' + id + '/preview');
    return <section className="editor-page"><p className="eyebrow">Video production</p><h1>{job.status === 'failed' ? 'Render failed' : job.status === 'cancelled' ? 'Render cancelled' : 'Rendering video'}</h1>
      <JobProgress id={job.id} projectId={id}/></section>;
  } catch (error) {if (error instanceof ProjectError && error.status === 404) notFound(); throw error;}

  });
}
