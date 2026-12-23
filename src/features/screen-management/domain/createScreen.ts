import type { AppManifest, UiNode } from '@ankhorage/contracts';
import { upsertScreen } from '@ankhorage/templates/authoring';

import { createBlankScreenSpec } from './createBlankScreenSpec';

/***
 * Add a blank screen to the screen registry without ever replacing an existing screen. Navigator
 * routes and screen ordering are not touched.
 */
export function createScreen<TManifest extends Pick<AppManifest, 'screens'>>(
  manifest: TManifest,
  input: { readonly id: string; readonly name: string; readonly rootNodeId: string },
) {
  const blank = createBlankScreenSpec(input);
  if (!blank.ok) return blank;
  if (Object.hasOwn(manifest.screens, input.id))
    return { ok: false, reason: 'existing-screen-id' } as const;
  if (Object.values(manifest.screens).some(({ root }) => containsNodeId(root, input.rootNodeId)))
    return { ok: false, reason: 'existing-node-id' } as const;
  return { ok: true, manifest: upsertScreen(manifest, blank.screen).manifest } as const;
}

/*** Search every authored branch of one tree, including slots and repeat empty states. */
function containsNodeId(node: UiNode, nodeId: string): boolean {
  return (
    node.id === nodeId ||
    [
      ...(node.children ?? []),
      ...(node.repeat?.empty ?? []),
      ...Object.values(node.slots ?? {}).flat(),
    ].some((child) => containsNodeId(child, nodeId))
  );
}
