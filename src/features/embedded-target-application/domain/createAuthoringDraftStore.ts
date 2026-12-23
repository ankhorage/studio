import type { StateAdapter } from '@ankhorage/contracts';

import type { AuthoringDraft } from '@/types/authoringDraft';

/*** Read and observe one node's input drafts in Runtime's canonical state adapter. */
export function createAuthoringDraftStore(
  stateAdapter: StateAdapter | undefined,
  path: readonly string[] | undefined,
) {
  const read = () => {
    const result = path === undefined ? undefined : stateAdapter?.get<AuthoringDraft>(path);
    return result?.ok ? result.data : undefined;
  };

  return {
    getSnapshot: read,
    set: (draft: AuthoringDraft) => {
      if (path !== undefined) stateAdapter?.set(path, draft);
    },
    subscribe: (listener: () => void) => {
      if (stateAdapter === undefined || path === undefined) return () => undefined;
      const result = stateAdapter.subscribe(path, listener);
      return () => {
        if (result.ok) void result.data.unsubscribe();
      };
    },
  };
}
