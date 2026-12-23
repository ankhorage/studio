import type { UiNode } from '@ankhorage/contracts';

import { isValidManifestIdentity } from '@/utils/isValidManifestIdentity';

import { readSupportedComponent } from '../utils/readSupportedComponent';

/***
 * Construct one unattached UiNode from a published component blueprint. The caller owns the node
 * identity and where the node is placed; blueprint defaults are copied, never shared.
 */
export function createComponentNode(input: { readonly id: string; readonly type: string }) {
  if (!isValidManifestIdentity(input.id)) return { ok: false, reason: 'invalid-node-id' } as const;
  const component = readSupportedComponent(input.type);
  if (component === undefined) return { ok: false, reason: 'unsupported-component' } as const;
  const { defaultProps } = component.blueprint;
  const node: UiNode = {
    id: input.id,
    type: input.type,
    ...(defaultProps === undefined ? {} : { props: structuredClone({ ...defaultProps }) }),
  };
  return { ok: true, node } as const;
}
