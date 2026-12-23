import { MEDIA_ASSET_KINDS, type StateAdapter } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';
import type { AnkhAuthoringMediaDraft } from '@ankhorage/templates/authoring';
import { useEffect, useMemo, useSyncExternalStore } from 'react';

import type { EmbeddedTargetScope } from '@/types/embeddedTargetApplication';

import { createAuthoringMediaDraftExecutor } from '../../application/createAuthoringMediaDraftExecutor';
import { MEDIA_DRAFT_MUTATION_CAPABILITY } from '../../constants/authoringMutation';
import { createAuthoringDraftStore } from '../../domain/createAuthoringDraftStore';
import { createAuthoringMediaDraftContext } from '../../domain/createAuthoringMediaDraftContext';
import { createAuthoringMediaDraftPath } from '../../domain/createAuthoringMediaDraftPath';

const EMPTY_MEDIA_DRAFT = { kind: MEDIA_ASSET_KINDS[0], name: '', url: '' };

/***
 * Keep the URL media draft of the active project revision in the Runtime state adapter, independent
 * of the selected screen or node, and add its draft capability under Edit authority only.
 */
export function useAuthoringMediaDraft(
  scope: EmbeddedTargetScope,
  stateAdapter: StateAdapter | undefined,
  baseExecutor: RuntimeCapabilityExecutor | undefined,
) {
  const { authoringExecutor, projectId, revisionId } = scope;
  const path = useMemo(
    () =>
      authoringExecutor === undefined || projectId === undefined || revisionId === undefined
        ? undefined
        : createAuthoringMediaDraftPath(projectId, revisionId),
    [authoringExecutor, projectId, revisionId],
  );
  const store = useMemo(
    () => createAuthoringDraftStore<AnkhAuthoringMediaDraft>(stateAdapter, path),
    [path, stateAdapter],
  );
  const stored = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useEffect(() => {
    if (stored === undefined) store.set({ ...EMPTY_MEDIA_DRAFT });
  }, [store, stored]);
  const capabilityExecutor = useMemo<RuntimeCapabilityExecutor | undefined>(() => {
    if (
      baseExecutor === undefined ||
      stateAdapter === undefined ||
      path === undefined ||
      projectId === undefined ||
      revisionId === undefined
    )
      return baseExecutor;
    const draftExecutor = createAuthoringMediaDraftExecutor({
      projectId,
      revisionId,
      stateAdapter,
    });
    return (args) =>
      args.capability === MEDIA_DRAFT_MUTATION_CAPABILITY
        ? draftExecutor(args)
        : baseExecutor(args);
  }, [baseExecutor, path, projectId, revisionId, stateAdapter]);

  return {
    capabilityExecutor,
    mediaDraft: path === undefined ? undefined : createAuthoringMediaDraftContext(stored, path),
  };
}
