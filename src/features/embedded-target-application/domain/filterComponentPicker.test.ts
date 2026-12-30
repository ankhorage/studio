import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';
import { createAnkhComponentPicker } from '@ankhorage/templates/authoring';

import manifest from '@/ankh.manifest';

import { createComponentPickerPlacement } from './createComponentPickerPlacement';
import { filterComponentPicker } from './filterComponentPicker';
import { listAcceptedComponentTypes } from './listAcceptedComponentTypes';

const screen = manifest.screens['studio-workspace'];
const children: readonly UiNode[] = [
  { id: 'target-heading', type: 'Heading' },
  { id: 'target-image', type: 'Image' },
];
const project = {
  ...manifest,
  screens: {
    ...manifest.screens,
    [screen.id]: { ...screen, root: { ...screen.root, children: [...children] } },
  },
};

/*** Compose the filtered picker of one selected node, as Studio does. */
function pick(nodeId: string) {
  const placement = createComponentPickerPlacement(project, { nodeId, screenId: screen.id });
  const acceptedTypes = listAcceptedComponentTypes(project, placement);
  const picker = filterComponentPicker(
    createAnkhComponentPicker({
      search: { capability: 'studio.authoring.component-search.update', value: '' },
      mutation: { capability: 'templates.manifest.node.insert', input: {} },
      ...(placement === undefined ? {} : { placement }),
    }),
    acceptedTypes,
  );
  return { acceptedTypes, results: picker.node.children?.at(1) };
}

test('offers only the components the selected node accepts', () => {
  const { acceptedTypes, results } = pick('target-heading');

  expect(acceptedTypes.has('Text')).toBe(true);
  expect(results?.children?.map(({ id }) => id).sort()).toEqual(
    [...acceptedTypes].map((type) => `ankh-component-picker-item-${type}`).sort(),
  );
});

test('offers no insertion card for a node that accepts no component', () => {
  const { acceptedTypes, results } = pick('target-image');

  expect(acceptedTypes.size).toBe(0);
  expect(results?.type).toBe('EmptyState');
  expect(results?.children).toBeUndefined();
});
