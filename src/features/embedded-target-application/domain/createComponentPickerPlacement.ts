import type { AppManifest } from '@ankhorage/contracts';
import {
  type AnkhComponentPickerPlacement,
  resolveManifestUiNode,
} from '@ankhorage/templates/authoring';

/***
 * Append the next component to the selected node's default children, under an identity that no
 * screen node or retained binding owns. There is no destination while the selection does not
 * resolve to exactly one node. Templates decides whether the node accepts the component.
 */
export function createComponentPickerPlacement(
  manifest: AppManifest,
  { nodeId, screenId }: { readonly nodeId?: string; readonly screenId?: string },
): AnkhComponentPickerPlacement | undefined {
  if (nodeId === undefined) return undefined;
  const selection = resolveManifestUiNode(manifest, nodeId, screenId);
  if (selection.status !== 'resolved') return undefined;
  const { node } = selection.resolved;
  return {
    index: node.children?.length ?? 0,
    nodeId: findUnusedNodeId(manifest, 1),
    parentId: node.id,
    screenId: selection.resolved.screenId,
  };
}

/*** Count upwards to the first identity Templates reports as missing and no binding still claims. */
function findUnusedNodeId(manifest: AppManifest, ordinal: number): string {
  const candidate = `node-${ordinal}`;
  const resolution = resolveManifestUiNode(manifest, candidate);
  const unused =
    resolution.status === 'rejected' &&
    resolution.diagnostics.some(({ code }) => code === 'missing-node') &&
    !Object.entries(manifest.dataBindings ?? {}).some(
      ([key, binding]) => key === candidate || binding.componentId === candidate,
    );
  return unused ? candidate : findUnusedNodeId(manifest, ordinal + 1);
}
