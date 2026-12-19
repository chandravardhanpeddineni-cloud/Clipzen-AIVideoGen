import {withPageMember} from '../../src/auth/server';
import {preferences, connectionConfig} from '../../src/workflow/publishing-store';
import {WorkspaceSettings} from '../../src/ui/WorkspaceSettings';
export const dynamic = 'force-dynamic';
export default async function Settings() {
  return withPageMember(async member => {
  const initial = await preferences();
  const config = connectionConfig();
  const connection = config ? {id: config.accountId, username: config.username, state: 'configured' as const} : null;
  return <WorkspaceSettings initial={initial} connection={connection} isAdmin={member.role === 'admin'}/>;

  });
}
