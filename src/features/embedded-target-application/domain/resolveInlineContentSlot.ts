import type { AppManifest } from '@ankhorage/contracts';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import type {
  EmbeddedTargetInlineContentSlot,
  EmbeddedTargetSelection,
} from '@/types/embeddedTargetApplication';

/** The primary literal content slot of each supported ZORA component and the prop that renders it. */
const INLINE_CONTENT_SLOTS: Readonly<
  Record<string, { readonly property: string; readonly renderProperty: string } | undefined>
> = {
  Button: { property: 'children', renderProperty: 'children' },
  Card: { property: 'title', renderProperty: 'title' },
  Heading: { property: 'text', renderProperty: 'children' },
  Text: { property: 'text', renderProperty: 'children' },
};

/*** Resolve the literal content slot of one screen-qualified node, failing closed for anything not authorable inline. */
export function resolveInlineContentSlot(
  manifest: AppManifest,
  target: EmbeddedTargetSelection,
): EmbeddedTargetInlineContentSlot | undefined {
  const resolution = resolveManifestUiNode(manifest, target.nodeId, target.screenId);
  if (resolution.status === 'rejected') return undefined;

  const { node } = resolution.resolved;
  const slot = INLINE_CONTENT_SLOTS[node.type];
  const schema = Object.values(ZORA_COMPONENT_META).find(({ name }) => name === node.type)?.props[
    slot?.property ?? ''
  ];
  if (
    slot === undefined ||
    schema?.type !== 'string' ||
    schema.authoring?.authority !== 'instance'
  ) {
    return undefined;
  }

  const value = Object.entries(node.props ?? {}).find(([name]) => name === slot.property)?.[1];
  if (typeof value !== 'string' || isBoundProperty(manifest, node.id, slot.property)) {
    return undefined;
  }
  return { ...slot, value };
}

/*** Treat a property with a data binding as read-only; Templates also rejects it on mutation. */
function isBoundProperty(manifest: AppManifest, nodeId: string, property: string): boolean {
  return Object.values(manifest.dataBindings ?? {}).some(
    (binding) =>
      binding.componentId === nodeId &&
      Object.keys(binding.props ?? {}).some((name) => name === property),
  );
}
