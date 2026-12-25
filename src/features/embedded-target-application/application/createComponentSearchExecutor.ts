import type { DataSourceDiagnostic, StateAdapter } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';

import { COMPONENT_SEARCH_CAPABILITY } from '../constants/authoringMutation';

/***
 * Add the component search capability to the scoped executor. It stores only a query addressed to
 * the active project and loaded revision, and writes nothing to the manifest.
 */
export function createComponentSearchExecutor(input: {
  readonly baseExecutor: RuntimeCapabilityExecutor | undefined;
  readonly projectId: string;
  readonly revisionId: string;
  readonly stateAdapter: StateAdapter | undefined;
  readonly statePath: readonly string[];
}): RuntimeCapabilityExecutor {
  const { baseExecutor, projectId, revisionId, statePath, stateAdapter } = input;
  return (args) => {
    if (args.capability !== COMPONENT_SEARCH_CAPABILITY)
      return (
        baseExecutor?.(args) ??
        Promise.resolve(rejected('missing-adapter', 'Edit authority is unavailable.'))
      );
    const request: Readonly<Record<string, unknown>> =
      typeof args.input === 'object' && args.input !== null ? { ...args.input } : {};
    const { value } = request;
    if (
      request.projectId !== projectId ||
      request.revisionId !== revisionId ||
      typeof value !== 'string'
    )
      return Promise.resolve(
        rejected('invalid-input', 'The search does not address the active project revision.'),
      );
    if (stateAdapter === undefined)
      return Promise.resolve(rejected('missing-adapter', 'Search state is unavailable.'));
    const written = stateAdapter.set(statePath, value);
    return Promise.resolve(
      written.ok ? { data: null, ok: true } : rejected(written.error.code, written.error.message),
    );
  };
}

/*** Return one normalized Runtime diagnostic without changing the query. */
function rejected(code: DataSourceDiagnostic['code'], message: string) {
  return { diagnostics: [{ code, message, severity: 'error' as const }], ok: false as const };
}
