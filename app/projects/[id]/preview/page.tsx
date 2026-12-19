import {withPageMember} from '../../../../src/auth/server';
import {notFound, redirect} from 'next/navigation';
import {workflowBundle, getTrack, ProjectError} from '../../../../src/projects/store';
import {VideoPreview} from '../../../../src/ui/VideoPreview';
export const dynamic = 'force-dynamic';
export default async function PreviewPage({params}: {params: Promise<{id: string}>}) {
  return withPageMember(async () => {
  const {id} = await params;
  try {
    const bundle = await workflowBundle(id);
    if (!bundle.video) redirect('/projects/' + id);
    return <VideoPreview project={bundle.project} video={bundle.video} track={await getTrack(bundle.video.trackId, bundle.video.captionRevision)}/>;
  } catch (error) {if (error instanceof ProjectError && error.status === 404) notFound(); throw error;}

  });
}
