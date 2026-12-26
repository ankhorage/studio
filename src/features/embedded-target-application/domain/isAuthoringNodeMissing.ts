import type { AppManifest } from '@ankhorage/contracts';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';

/*** Tell whether a selected node no longer exists anywhere in a saved revision. */
export function isAuthoringNodeMissing(manifest: AppManifest, nodeId: string): boolean {
  return resolveManifestUiNode(manifest, nodeId).diagnostics.some(
    ({ code }) => code === 'missing-node',
  );
}
