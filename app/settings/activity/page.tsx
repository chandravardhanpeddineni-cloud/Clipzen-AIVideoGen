import {withPageMember} from '../../../src/auth/server';
import {listPublishJobs} from '../../../src/workflow/publishing-store';
import {PublishingActivity} from '../../../src/ui/PublishingActivity';
export const dynamic = 'force-dynamic';
export default async function Activity() {
  return withPageMember(async () => {return <PublishingActivity initial={await listPublishJobs()}/>;
  });
}
