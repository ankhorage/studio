import type { StateAdapter } from '@ankhorage/contracts';

import type {
  EmbeddedTargetAuthoringState,
  EmbeddedTargetSelection,
} from '@/types/embeddedTargetApplication';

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
          selection: ['workspace', 'authoring', projectId, 'selection'],
        };
  let state = readProjectAuthoringState(stateAdapter, paths);

  return {
    getSnapshot: () => state,
    setSelection: (selection: EmbeddedTargetSelection | undefined) => {
      if (stateAdapter === undefined || paths === undefined) return;
      stateAdapter.set(
        paths.selection,
        selection === undefined ? null : { nodeId: selection.nodeId, screenId: selection.screenId },
      );
    },
    subscribe: (listener: () => void) => {
      if (stateAdapter === undefined || paths === undefined) return () => undefined;
      const subscriptions = [paths.mode, paths.selection].flatMap((path) => {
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

/*** Reads the supported mode and screen-qualified selection from one project-owned Runtime state path. */
function readProjectAuthoringState(
  stateAdapter: StateAdapter | undefined,
  paths: { readonly mode: readonly string[]; readonly selection: readonly string[] } | undefined,
): EmbeddedTargetAuthoringState {
  const mode = paths === undefined ? undefined : stateAdapter?.get<string>(paths.mode);
  const selection = paths === undefined ? undefined : stateAdapter?.get(paths.selection);
  return {
    mode: mode?.ok && (mode.data === 'edit' || mode.data === 'preview') ? mode.data : 'preview',
    selection: selection?.ok ? readEmbeddedTargetSelection(selection.data) : undefined,
  };
}

/*** Accept only complete screen-qualified selections from the project-owned Runtime state. */
function readEmbeddedTargetSelection(value: unknown): EmbeddedTargetSelection | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  const { nodeId, screenId } = value as Record<string, unknown>;
  return typeof nodeId === 'string' && typeof screenId === 'string'
    ? { nodeId, screenId }
    : undefined;
}
