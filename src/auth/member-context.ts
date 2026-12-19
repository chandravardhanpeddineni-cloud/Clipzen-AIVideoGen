import {AsyncLocalStorage} from 'node:async_hooks';

const memberContext = new AsyncLocalStorage<string>();

export function withMemberContext<T>(memberId: string, operation: () => T): T {
  return memberContext.run(memberId, operation);
}

export function currentMemberId() {
  return memberContext.getStore() ?? null;
}
