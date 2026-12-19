import {withPageMember} from '../../../../src/auth/server';
import {notFound, redirect} from 'next/navigation';
import {workflowBundle, listVersions, ProjectError} from '../../../../src/projects/store';
import {StoryboardReview} from '../../../../src/ui/WorkflowActions';
export const dynamic = 'force-dynamic';
export default async function ReviewPage({params}: {params: Promise<{id: string}>}) {
  return withPageMember(async () => {
  const {id} = await params;
  try {
    const {project, voice} = await workflowBundle(id);
    if (!project.currentVersionId) redirect('/projects/' + id);
    const versions = await listVersions(id);
    return <StoryboardReview project={project} versions={versions} voice={voice}/>;
  } catch (error) {if (error instanceof ProjectError && error.status === 404) notFound(); throw error;}

  });
}
