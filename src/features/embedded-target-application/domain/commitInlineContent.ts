import type { AppManifest } from '@ankhorage/contracts';
import { updateManifestUiNodeProperty } from '@ankhorage/templates/authoring';

import type { EmbeddedTargetSelection } from '@/types/embeddedTargetApplication';

import { resolveInlineContentSlot } from './resolveInlineContentSlot';

/*** Apply an inline content edit through Templates' validated immutable mutation, or reject it unchanged. */
export function commitInlineContent(
  manifest: AppManifest,
  target: EmbeddedTargetSelection,
  value: string,
): AppManifest | undefined {
  const slot = resolveInlineContentSlot(manifest, target);
  if (slot === undefined) return undefined;
  if (slot.value === value) return manifest;

  const updated = updateManifestUiNodeProperty(manifest, {
    nodeId: target.nodeId,
    property: slot.property,
    screenId: target.screenId,
    value,
  });
  return updated.status === 'updated' ? updated.manifest : undefined;
}
