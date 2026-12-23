import type { StateAdapter, StateValue } from '@ankhorage/contracts';

import type { AuthoringDraft } from '@/types/authoringDraft';

/*** Read and observe one transient authoring draft in Runtime's canonical state adapter. */
export function createAuthoringDraftStore<TDraft = AuthoringDraft>(
  stateAdapter: StateAdapter | undefined,
  path: readonly string[] | undefined,
) {
  const read = () => {
    const result = path === undefined ? undefined : stateAdapter?.get<TDraft & StateValue>(path);
    return result?.ok && 'data' in result ? result.data : undefined;
  };

  return {
    getSnapshot: read,
    set: (draft: TDraft & StateValue) => {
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
