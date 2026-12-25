import { useEffect, useMemo, useSyncExternalStore } from 'react';

import type { StateAdapter, StateValue } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';

import type { EmbeddedTargetScope } from '@/types/embeddedTargetApplication';

import { createAuthoringDraftStore } from '../../domain/createAuthoringDraftStore';

/***
 * Keep one value draft of the active project revision in the Runtime state adapter, independent of
 * the selected screen or node, and add its draft capability under Edit authority only. Every option
 * other than the scope, adapter and base executor must be referentially stable.
 */
export function useAuthoringValueDraft<TDraft extends object>({
  baseExecutor,
  capability,
  createExecutor,
  createPath,
  initialValue,
  scope,
  stateAdapter,
}: {
  readonly baseExecutor: RuntimeCapabilityExecutor | undefined;
  readonly capability: string;
  readonly initialValue: TDraft & StateValue;
  readonly scope: EmbeddedTargetScope;
  readonly stateAdapter: StateAdapter | undefined;
  readonly createExecutor: (input: {
    readonly projectId: string;
    readonly revisionId: string;
    readonly stateAdapter: StateAdapter;
  }) => RuntimeCapabilityExecutor;
  readonly createPath: (projectId: string, revisionId: string) => readonly string[];
}) {
  const { authoringExecutor, projectId, revisionId } = scope;
  const path = useMemo(
    () =>
      authoringExecutor === undefined || projectId === undefined || revisionId === undefined
        ? undefined
        : createPath(projectId, revisionId),
    [authoringExecutor, createPath, projectId, revisionId],
  );
  const store = useMemo(
    () => createAuthoringDraftStore<TDraft>(stateAdapter, path),
    [path, stateAdapter],
  );
  const stored = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useEffect(() => {
    if (stored === undefined) store.set({ ...initialValue });
  }, [initialValue, store, stored]);
  const capabilityExecutor = useMemo<RuntimeCapabilityExecutor | undefined>(() => {
    if (
      baseExecutor === undefined ||
      stateAdapter === undefined ||
      path === undefined ||
      projectId === undefined ||
      revisionId === undefined
    )
      return baseExecutor;
    const draftExecutor = createExecutor({ projectId, revisionId, stateAdapter });
    return (args) => (args.capability === capability ? draftExecutor(args) : baseExecutor(args));
  }, [baseExecutor, capability, createExecutor, path, projectId, revisionId, stateAdapter]);

  return { capabilityExecutor, path, value: stored };
}
