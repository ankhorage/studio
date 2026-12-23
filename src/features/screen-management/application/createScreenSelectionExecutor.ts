import type { ScreenRegistry } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';

import { SCREEN_SELECTION_CAPABILITY } from '../constants/screenSelection';

/***
 * Add the host's screen selection capability to the scoped executor. Selection needs no Edit
 * authority, accepts only a registered canonical screen identity and writes nothing.
 */
export function createScreenSelectionExecutor(input: {
  readonly baseExecutor: RuntimeCapabilityExecutor | undefined;
  readonly onSelectScreen: (screenId: string) => void;
  readonly screenRegistry: ScreenRegistry;
}): RuntimeCapabilityExecutor {
  const { baseExecutor, onSelectScreen, screenRegistry } = input;
  return (args) => {
    if (args.capability !== SCREEN_SELECTION_CAPABILITY)
      return (
        baseExecutor?.(args) ??
        Promise.resolve(rejected('missing-adapter', 'Edit authority is unavailable.'))
      );
    const screenId: unknown =
      typeof args.input === 'object' && args.input !== null
        ? Reflect.get(args.input, 'screenId')
        : undefined;
    if (
      typeof screenId !== 'string' ||
      !Object.values(screenRegistry).some(({ id }) => id === screenId)
    )
      return Promise.resolve(rejected('invalid-input', 'The screen is not in the active draft.'));
    onSelectScreen(screenId);
    return Promise.resolve({ data: null, ok: true });
  };
}

/*** Return one normalized Runtime diagnostic without selecting a screen. */
function rejected(code: 'invalid-input' | 'missing-adapter', message: string) {
  return { diagnostics: [{ code, message, severity: 'error' as const }], ok: false as const };
}
