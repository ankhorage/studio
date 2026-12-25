import { useMemo, useSyncExternalStore } from 'react';

import type { StateAdapter } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';
import { createAnkhLayerTree } from '@ankhorage/templates/authoring';

import type { EmbeddedTargetScope } from '@/types/embeddedTargetApplication';

import { createLayerTreeExecutor } from '../../application/createLayerTreeExecutor';
import {
  LAYER_TREE_CAPABILITIES,
  TREE_MUTATION_CAPABILITIES,
} from '../../constants/authoringMutation';
import { createAuthoringDraftStore } from '../../domain/createAuthoringDraftStore';

/***
 * Own the layer tree's controlled state and compose the published tree for the route's screen. It
 * exists only under Edit authority, so Preview can neither change the selection nor the manifest.
 */
export function useLayerTree(
  scope: EmbeddedTargetScope,
  stateAdapter: StateAdapter | undefined,
  baseExecutor: RuntimeCapabilityExecutor | undefined,
  screenId: string | undefined,
) {
  const { authoringExecutor, manifest, projectId, revisionId, selectedComponentId } = scope;
  const expansionPath = useMemo(
    () =>
      projectId === undefined || revisionId === undefined || screenId === undefined
        ? undefined
        : ['workspace', 'authoring', projectId, revisionId, 'layer-tree-expansion', screenId],
    [projectId, revisionId, screenId],
  );
  const store = useMemo(
    () => createAuthoringDraftStore<readonly string[]>(stateAdapter, expansionPath),
    [stateAdapter, expansionPath],
  );
  const expandedIds = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

  if (
    authoringExecutor === undefined ||
    projectId === undefined ||
    revisionId === undefined ||
    screenId === undefined ||
    expansionPath === undefined
  )
    return { capabilityExecutor: baseExecutor, layerTree: undefined };
  const input = {
    projectId: { kind: 'literal' as const, value: projectId },
    revisionId: { kind: 'literal' as const, value: revisionId },
  };
  return {
    capabilityExecutor: createLayerTreeExecutor({
      baseExecutor,
      expansionPath,
      onSelectionChange: scope.onSelectionChange,
      projectId,
      revisionId,
      selectedComponentId,
      stateAdapter,
    }),
    layerTree: () =>
      createAnkhLayerTree({
        expandedIds: expandedIds ?? [],
        expansion: { capability: LAYER_TREE_CAPABILITIES.expansion, input },
        manifest,
        move: { capability: TREE_MUTATION_CAPABILITIES.nodeMove, input },
        remove: { capability: TREE_MUTATION_CAPABILITIES.nodeRemove, input },
        screenId,
        selectedIds: selectedComponentId === undefined ? [] : [selectedComponentId],
        selection: { capability: LAYER_TREE_CAPABILITIES.selection, input },
      }),
  };
}
