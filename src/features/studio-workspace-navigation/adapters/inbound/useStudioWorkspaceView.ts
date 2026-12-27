import { useCallback, useSyncExternalStore } from 'react';

import { useManifestContext } from '@ankhorage/runtime';

const VIEW_PATH = 'workspaceView';

/***
 * Share the Projects or Templates choice between Navigator's root destinations and the manifest's
 * workspace panels through Runtime's canonical state.
 */
export function useStudioWorkspaceView() {
  const { stateAdapter } = useManifestContext();
  const subscribe = useCallback(
    (listener: () => void) => {
      const subscription = stateAdapter?.subscribe(VIEW_PATH, listener);
      return () => {
        if (subscription?.ok) void subscription.data.unsubscribe();
      };
    },
    [stateAdapter],
  );
  const readView = () => {
    const stored = stateAdapter?.get<string>(VIEW_PATH);
    return stored?.ok && stored.data === 'templates' ? 'templates' : 'projects';
  };
  const view = useSyncExternalStore(subscribe, readView, readView);
  const selectView = useCallback(
    (routeId: string) => {
      if (routeId === 'projects' || routeId === 'templates') stateAdapter?.set(VIEW_PATH, routeId);
    },
    [stateAdapter],
  );
  return { view, selectView };
}
