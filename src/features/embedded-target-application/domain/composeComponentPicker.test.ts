import { expect, test } from 'bun:test';

import { createAnkhComponentPicker } from '@ankhorage/templates/authoring';

import manifest from '@/ankh.manifest';

import { composeComponentPicker } from './composeComponentPicker';
import { createLiveAuthoringConfiguration } from './createLiveAuthoringConfiguration';

const nodeId = manifest.screens['studio-workspace'].root.id;
const picker = createAnkhComponentPicker({
  search: { capability: 'studio.authoring.component-search.update', value: '' },
});

test('delivers the published picker as the only properties content, with its own feedback', () => {
  const configuration = createLiveAuthoringConfiguration(manifest, 'project', 'revision', {
    nodeId,
  });
  const composed = composeComponentPicker(configuration, picker);
  const children = composed.screens.properties?.children ?? [];

  expect(children.map(({ id }) => id)).toEqual(['ankh-component-picker-feedback', picker.node.id]);
  expect(children.at(-1)).toBe(picker.node);
  expect(composed.dataBindings).toMatchObject(configuration.dataBindings);
  expect(composed.dataBindings['ankh-component-picker-feedback']).toBeDefined();
  expect({ ...composed.screens, properties: undefined }).toEqual({
    ...configuration.screens,
    properties: undefined,
  });
});

test('leaves a configuration without a selected node unchanged', () => {
  const configuration = createLiveAuthoringConfiguration(manifest, 'project', 'revision');

  expect(composeComponentPicker(configuration, picker)).toBe(configuration);
});
