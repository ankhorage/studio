import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';

import { rejected } from './rejected';

/*** Hand a capability this executor does not own to the base executor, or refuse it without one. */
export function delegateToBaseExecutorAsync(
  baseExecutor: RuntimeCapabilityExecutor | undefined,
  args: Parameters<RuntimeCapabilityExecutor>[0],
) {
  return (
    baseExecutor?.(args) ??
    Promise.resolve(rejected('missing-adapter', 'Edit authority is unavailable.'))
  );
}
