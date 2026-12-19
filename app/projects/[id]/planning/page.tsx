import {withPageMember} from '../../../../src/auth/server';
import {notFound, redirect} from 'next/navigation';
import {getProject, getPlanningJob, ProjectError} from '../../../../src/projects/store';
import {PlanningStatus} from '../../../../src/ui/PlanningStatus';

export const dynamic = 'force-dynamic';
export default async function PlanningPage({params, searchParams}: {params: Promise<{id: string}>; searchParams: Promise<{job?: string}>}) {
  return withPageMember(async () => {
  const {id} = await params;
  try {
    const project = await getProject(id);
    const jobId = (await searchParams).job || project.activeJobId;
    if (!jobId) redirect(project.currentVersionId ? '/projects/' + id + '/review' : '/projects/' + id);
    const job = await getPlanningJob(jobId);
    if (job.projectId !== id) notFound();
    return <PlanningStatus jobId={jobId} projectId={id}/>;
  } catch (error) {if (error instanceof ProjectError && error.status === 404) notFound(); throw error;}

  });
}
