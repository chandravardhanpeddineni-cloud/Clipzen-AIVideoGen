'use client';

import {useRouter} from 'next/navigation';
import {authClient} from '../auth/client';

export function MemberControls() {
  const router = useRouter();
  const {data} = authClient.useSession();
  const user = data?.user;
  return <div className="member-controls">
    {user && <span className="member-identity" title={user.email}>{user.name || user.email}</span>}
    <button type="button" className="sample-button" disabled={!user} onClick={async () => {
      await authClient.signOut();
      router.replace('/sign-in'); router.refresh();
    }}>Sign out</button>
  </div>;
}
