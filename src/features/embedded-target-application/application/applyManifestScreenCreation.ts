import { type AppManifest, parseAppManifest } from '@ankhorage/contracts';
import { createScreen } from '@ankhorage/templates/authoring';

import { SCREEN_CREATION_CAPABILITY } from '../constants/screenMutation';

/***
 * Translate one serialized screen creation request into Templates' `createScreen`. Returns nothing
 * for another capability or a malformed request; Templates owns identity and creation rules.
 */
export function applyManifestScreenCreation(
  manifest: AppManifest,
  capability: string,
  payload: Readonly<Record<string, unknown>>,
) {
  if (capability !== SCREEN_CREATION_CAPABILITY) return undefined;
  const { id, name, rootNodeId } = payload;
  if (typeof id !== 'string' || typeof name !== 'string' || typeof rootNodeId !== 'string')
    return undefined;
  const result = createScreen(manifest, { id, name, rootNodeId });
  if (!result.ok)
    return {
      diagnostics: [
        { code: 'invalid-input' as const, message: `Screen creation rejected: ${result.reason}.` },
      ],
      status: 'rejected' as const,
    };
  return parseAppManifest(result.manifest).ok
    ? { manifest: result.manifest, status: 'updated' as const }
    : undefined;
}
