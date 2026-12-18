import {notFound, redirect} from 'next/navigation';
import {workflowBundle, ProjectError} from '../../../../src/projects/store';
import {connectionView} from '../../../../src/workflow/publishing-store';
import {PublishForm} from '../../../../src/ui/PublishForm';
export const dynamic = 'force-dynamic';
export default async function PublishPage({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  try {
    const [{video}, connection] = await Promise.all([workflowBundle(id), connectionView()]);
    if (!video) redirect('/projects/' + id);
    return <PublishForm videoId={video.id} projectId={id} username={connection?.username ?? null}/>;
  } catch (error) {if (error instanceof ProjectError && error.status === 404) notFound(); throw error;}
}
