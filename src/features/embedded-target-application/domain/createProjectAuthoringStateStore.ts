import type { StateAdapter } from '@ankhorage/contracts';

import type { EmbeddedTargetAuthoringState } from '@/types/embeddedTargetApplication';

/*** Creates project-scoped authoring state backed by Runtime's canonical state adapter. */
export function createProjectAuthoringStateStore(
  stateAdapter: StateAdapter | undefined,
  projectId: string | undefined,
) {
  const paths =
    projectId === undefined
      ? undefined
      : {
          mode: ['workspace', 'authoring', projectId, 'mode'],
          selectedComponentId: ['workspace', 'authoring', projectId, 'selectedComponentId'],
        };
  let state = readProjectAuthoringState(stateAdapter, paths);

  return {
    getSnapshot: () => state,
    setMode: (mode: EmbeddedTargetAuthoringState['mode']) => {
      if (stateAdapter === undefined || paths === undefined) return;
      stateAdapter.set(paths.mode, mode);
    },
    setSelectedComponentId: (componentId: string | undefined) => {
      if (stateAdapter === undefined || paths === undefined) return;
      stateAdapter.set(paths.selectedComponentId, componentId ?? null);
    },
    subscribe: (listener: () => void) => {
      if (stateAdapter === undefined || paths === undefined) return () => undefined;
      const subscriptions = [paths.mode, paths.selectedComponentId].flatMap((path) => {
        const result = stateAdapter.subscribe(path, () => {
          state = readProjectAuthoringState(stateAdapter, paths);
          listener();
        });
        return result.ok ? [result.data] : [];
      });
      return () => {
        for (const subscription of subscriptions) void subscription.unsubscribe();
      };
    },
  };
}

/*** Reads the supported mode and selected component ID from one project-owned Runtime state path. */
function readProjectAuthoringState(
  stateAdapter: StateAdapter | undefined,
  paths:
    | { readonly mode: readonly string[]; readonly selectedComponentId: readonly string[] }
    | undefined,
): EmbeddedTargetAuthoringState {
  const mode = paths === undefined ? undefined : stateAdapter?.get<string>(paths.mode);
  const selectedComponentId =
    paths === undefined ? undefined : stateAdapter?.get<string>(paths.selectedComponentId);
  return {
    mode: mode?.ok && (mode.data === 'edit' || mode.data === 'preview') ? mode.data : 'preview',
    selectedComponentId:
      selectedComponentId?.ok && typeof selectedComponentId.data === 'string'
        ? selectedComponentId.data
        : undefined,
  };
}
