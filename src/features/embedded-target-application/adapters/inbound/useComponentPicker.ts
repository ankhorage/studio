import { useMemo, useSyncExternalStore } from 'react';

import type { StateAdapter } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';
import { createAnkhComponentPicker } from '@ankhorage/templates/authoring';

import type { EmbeddedTargetScope } from '@/types/embeddedTargetApplication';

import { createComponentSearchExecutor } from '../../application/createComponentSearchExecutor';
import {
  COMPONENT_SEARCH_CAPABILITY,
  TREE_MUTATION_CAPABILITIES,
} from '../../constants/authoringMutation';
import { createAuthoringDraftStore } from '../../domain/createAuthoringDraftStore';
import { createComponentPickerPlacement } from '../../domain/createComponentPickerPlacement';
import { filterComponentPicker } from '../../domain/filterComponentPicker';
import { listAcceptedComponentTypes } from '../../domain/listAcceptedComponentTypes';

/***
 * Own the picker's search state and compose the published picker for the route's selected node.
 * The destination, node identity and accepted components follow the live manifest, so each insertion
 * refreshes them.
 */
export function useComponentPicker(
  scope: EmbeddedTargetScope,
  stateAdapter: StateAdapter | undefined,
  baseExecutor: RuntimeCapabilityExecutor | undefined,
  selection: { readonly nodeId?: string; readonly screenId?: string },
) {
  const { authoringExecutor, manifest, projectId, revisionId } = scope;
  const statePath = useMemo(
    () =>
      projectId === undefined || revisionId === undefined
        ? undefined
        : ['workspace', 'authoring', projectId, revisionId, 'component-search'],
    [projectId, revisionId],
  );
  const store = useMemo(
    () => createAuthoringDraftStore<string>(stateAdapter, statePath),
    [stateAdapter, statePath],
  );
  const search = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot) ?? '';
  const placement = useMemo(
    () => createComponentPickerPlacement(manifest, selection),
    [manifest, selection],
  );
  const acceptedTypes = useMemo(
    () => listAcceptedComponentTypes(manifest, placement),
    [manifest, placement],
  );

  if (projectId === undefined || revisionId === undefined || statePath === undefined)
    return { capabilityExecutor: baseExecutor, picker: undefined };
  const request = {
    projectId: { kind: 'literal' as const, value: projectId },
    revisionId: { kind: 'literal' as const, value: revisionId },
  };
  return {
    capabilityExecutor:
      authoringExecutor === undefined
        ? baseExecutor
        : createComponentSearchExecutor({
            baseExecutor,
            projectId,
            revisionId,
            stateAdapter,
            statePath,
          }),
    picker: () =>
      filterComponentPicker(
        createAnkhComponentPicker({
          search: { capability: COMPONENT_SEARCH_CAPABILITY, input: request, value: search },
          ...(authoringExecutor === undefined
            ? {}
            : { mutation: { capability: TREE_MUTATION_CAPABILITIES.nodeInsert, input: request } }),
          ...(placement === undefined ? {} : { placement }),
        }),
        acceptedTypes,
      ),
  };
}
