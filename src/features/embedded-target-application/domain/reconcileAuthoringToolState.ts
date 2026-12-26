import type { AppManifest } from '@ankhorage/contracts';

import type { EmbeddedTargetAuthoringToolState } from '@/types/embeddedTargetApplication';

/***
 * Carry the tool state into another saved revision of the same project. Only a selected screen that the
 * revision no longer declares is dropped, together with the detail tab that depends on it.
 */
export function reconcileAuthoringToolState(
  tools: EmbeddedTargetAuthoringToolState,
  manifest: AppManifest,
): EmbeddedTargetAuthoringToolState {
  const { screenId } = tools;
  if (screenId === undefined || Object.values(manifest.screens).some(({ id }) => id === screenId))
    return tools;
  return { ...tools, screenId: undefined, screensTab: 'screens' };
}
