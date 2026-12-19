import {withPageMember} from '../../../../src/auth/server';
import Link from 'next/link';
import {notFound, redirect} from 'next/navigation';
import {workflowBundle, ProjectError} from '../../../../src/projects/store';
import {connectionView} from '../../../../src/workflow/publishing-store';
import {PublishForm} from '../../../../src/ui/PublishForm';
export const dynamic = 'force-dynamic';
export default async function PublishPage({params}: {params: Promise<{id: string}>}) {
  return withPageMember(async member => {
  const {id} = await params;
  try {
    const {video} = await workflowBundle(id);
    if (!video) redirect('/projects/' + id);
    if (member.role !== 'admin') return <section className="editor-page"><p className="eyebrow">Video export</p><h1>Publishing is restricted</h1>
      <div className="planning-panel"><p>The Instagram connection is shared by the workspace. Only the workspace owner can publish videos.</p>
        <Link className="button secondary" href={'/projects/' + id + '/preview'}>Back to video</Link></div>
    </section>;
    const connection = await connectionView();
    return <PublishForm videoId={video.id} projectId={id} username={connection?.username ?? null}/>;
  } catch (error) {if (error instanceof ProjectError && error.status === 404) notFound(); throw error;}

  });
}
