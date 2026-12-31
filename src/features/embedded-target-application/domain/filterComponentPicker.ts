import type { UiNode } from '@ankhorage/contracts';
import type { AnkhComponentPicker } from '@ankhorage/templates/authoring';

import { readBindingInvocation } from '@/utils/readBindingInvocation';

import { isRecord } from '../utils/isRecord';

/***
 * Keep only the picker cards whose insertion request names an accepted component, so that no card
 * is offered that could not change the manifest.
 */
export function filterComponentPicker(
  picker: AnkhComponentPicker,
  acceptedTypes: ReadonlySet<string>,
): AnkhComponentPicker {
  if (picker.availability === 'unavailable') return picker;
  return {
    ...picker,
    node: {
      ...picker.node,
      children: picker.node.children?.map((child) =>
        child.type === 'Grid' ? filterGrid(child, picker, acceptedTypes) : child,
      ),
    },
  };
}

/*** Filter the card grid, and explain an emptied one instead of rendering it. */
function filterGrid(
  grid: UiNode,
  picker: AnkhComponentPicker,
  acceptedTypes: ReadonlySet<string>,
): UiNode {
  const children = (grid.children ?? []).filter(({ id }) => {
    const request = Object.entries(picker.bindings).find(([key]) => key === id)?.[1];
    const press = Object.entries(request?.events ?? {}).find(([name]) => name === 'press')?.[1];
    const target = press?.at(0)?.target;
    const node = target && readBindingInvocation(target)?.input?.node;
    const value = node !== undefined && 'kind' in node && node.kind === 'literal' && node.value;
    return isRecord(value) && typeof value.type === 'string' && acceptedTypes.has(value.type);
  });
  return children.length > 0
    ? { ...grid, children }
    : {
        id: `${grid.id}-unaccepted`,
        type: 'EmptyState',
        props: {
          description: 'The selected element accepts none of these components.',
          title: 'No matching components',
        },
      };
}
