import type { DataSourceDiagnostic, StateAdapter } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';

import { LAYER_TREE_CAPABILITIES } from '../constants/authoringMutation';

/***
 * Add the layer tree's selection and expansion capabilities to the scoped executor. Both address the
 * active project and loaded revision, and neither writes to the manifest. Studio holds one selected
 * node, so a resulting multi-selection is narrowed to the newly activated identity.
 */
export function createLayerTreeExecutor(input: {
  readonly baseExecutor: RuntimeCapabilityExecutor | undefined;
  readonly expansionPath: readonly string[];
  readonly onSelectionChange: (componentId: string | undefined) => void;
  readonly projectId: string;
  readonly revisionId: string;
  readonly selectedComponentId: string | undefined;
  readonly stateAdapter: StateAdapter | undefined;
}): RuntimeCapabilityExecutor {
  const { baseExecutor, expansionPath, projectId, revisionId, stateAdapter } = input;
  return (args) => {
    const isSelection = args.capability === LAYER_TREE_CAPABILITIES.selection;
    if (!isSelection && args.capability !== LAYER_TREE_CAPABILITIES.expansion)
      return (
        baseExecutor?.(args) ??
        Promise.resolve(rejected('missing-adapter', 'Edit authority is unavailable.'))
      );
    const request: Readonly<Record<string, unknown>> =
      typeof args.input === 'object' && args.input !== null ? { ...args.input } : {};
    const ids = isSelection ? request.selectedIds : request.expandedIds;
    if (
      request.projectId !== projectId ||
      request.revisionId !== revisionId ||
      !isIdentityList(ids)
    )
      return Promise.resolve(
        rejected('invalid-input', 'The layer change does not address the active project revision.'),
      );
    if (isSelection) {
      input.onSelectionChange(ids.find((id) => id !== input.selectedComponentId) ?? ids[0]);
      return Promise.resolve({ data: null, ok: true });
    }
    if (stateAdapter === undefined)
      return Promise.resolve(rejected('missing-adapter', 'Layer state is unavailable.'));
    const written = stateAdapter.set(expansionPath, [...ids]);
    return Promise.resolve(
      written.ok ? { data: null, ok: true } : rejected(written.error.code, written.error.message),
    );
  };
}

/*** Accept only a list of non-empty node identities. */
function isIdentityList(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((id) => typeof id === 'string' && id.length > 0);
}

/*** Return one normalized Runtime diagnostic without changing the layer state. */
function rejected(code: DataSourceDiagnostic['code'], message: string) {
  return { diagnostics: [{ code, message, severity: 'error' as const }], ok: false as const };
}
