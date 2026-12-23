import type { AppManifest, UiNode } from '@ankhorage/contracts';
import {
  insertManifestUiNode,
  moveManifestUiNode,
  removeManifestUiNode,
} from '@ankhorage/templates/authoring';

import { TREE_MUTATION_CAPABILITIES } from '../constants/authoringMutation';

/***
 * Translate one serialized UI tree request into its published Templates operation. Returns nothing
 * for another capability or a malformed request; Templates owns every rule about the tree itself.
 */
export function applyManifestTreeMutation(
  manifest: AppManifest,
  capability: string,
  payload: Readonly<Record<string, unknown>>,
) {
  const { screenId } = payload;
  if (screenId !== undefined && !isIdentity(screenId)) return undefined;
  if (capability === TREE_MUTATION_CAPABILITIES.nodeRemove) {
    const { nodeId } = payload;
    return isIdentity(nodeId) ? removeManifestUiNode(manifest, { nodeId, screenId }) : undefined;
  }
  const { index, parentId, slot } = payload;
  if (typeof index !== 'number' || !isIdentity(parentId)) return undefined;
  if (slot !== undefined && !isIdentity(slot)) return undefined;
  const placement = { index, parentId, screenId, slot };
  if (capability === TREE_MUTATION_CAPABILITIES.nodeInsert) {
    const { node } = payload;
    return isIdentifiedNode(node)
      ? insertManifestUiNode(manifest, { ...placement, node })
      : undefined;
  }
  if (capability !== TREE_MUTATION_CAPABILITIES.nodeMove) return undefined;
  const { nodeId } = payload;
  return isIdentity(nodeId) ? moveManifestUiNode(manifest, { ...placement, nodeId }) : undefined;
}

/*** Accept only a non-empty string as a canonical identity or slot name. */
function isIdentity(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

/*** Require an explicit identity and type; Templates validates the complete node against Contracts. */
function isIdentifiedNode(value: unknown): value is UiNode {
  return (
    typeof value === 'object' &&
    value !== null &&
    isIdentity(Reflect.get(value, 'id')) &&
    isIdentity(Reflect.get(value, 'type'))
  );
}
