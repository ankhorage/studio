import type { AppManifest } from '@ankhorage/contracts';
import {
  type AnkhComponentPickerPlacement,
  createComponentNode,
  createComponentPickerCatalog,
  insertManifestUiNode,
} from '@ankhorage/templates/authoring';

/***
 * Name the catalog components the destination accepts, by asking Templates' insertion operation for
 * each one. Nothing is stored, and Studio restates no placement rule.
 */
export function listAcceptedComponentTypes(
  manifest: AppManifest,
  placement: AnkhComponentPickerPlacement | undefined,
): ReadonlySet<string> {
  if (placement === undefined) return new Set();
  const { nodeId, ...destination } = placement;
  return new Set(
    createComponentPickerCatalog().flatMap(({ type }) => {
      const created = createComponentNode({ id: nodeId, type });
      return created.ok &&
        insertManifestUiNode(manifest, { ...destination, node: created.node }).status === 'updated'
        ? [type]
        : [];
    }),
  );
}
