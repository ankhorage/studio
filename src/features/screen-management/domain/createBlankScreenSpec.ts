import type { ScreenSpec } from '@ankhorage/contracts';

import { createComponentNode } from '@/features/component-authoring/domain/createComponentNode';
import { isValidManifestIdentity } from '@/utils/isValidManifestIdentity';

/*** Construct an unattached ScreenSpec whose root is the published Screen blueprint. */
export function createBlankScreenSpec(input: {
  readonly id: string;
  readonly name: string;
  readonly rootNodeId: string;
}) {
  if (!isValidManifestIdentity(input.id))
    return { ok: false, reason: 'invalid-screen-id' } as const;
  if (input.name.trim().length === 0) return { ok: false, reason: 'invalid-screen-name' } as const;
  const root = createComponentNode({ id: input.rootNodeId, type: 'Screen' });
  if (!root.ok) return root;
  const screen: ScreenSpec = { id: input.id, name: input.name, root: root.node };
  return { ok: true, screen } as const;
}
