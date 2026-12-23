import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import { expect, test } from 'bun:test';

import { createComponentPickerCatalog } from './createComponentPickerCatalog';

test('lists only direct manifest components with published blueprints and no manifest policy', () => {
  const types = createComponentPickerCatalog().map(({ type }) => type);
  const expected = Object.values(ZORA_COMPONENT_META)
    .filter(
      (meta) =>
        meta.directManifestNode &&
        meta.blueprint !== undefined &&
        meta.manifestPolicy === undefined,
    )
    .map(({ name }) => name);

  expect([...types].sort()).toEqual([...expected].sort());
  expect(types).toContain('Screen');
  expect(types).not.toContain('MissingElement');
  expect(types).not.toContain('View');
});

test('presents published blueprint labels in label order', () => {
  const catalog = createComponentPickerCatalog();
  const labels = catalog.map(({ label }) => label);

  expect(labels).toEqual([...labels].sort((left, right) => left.localeCompare(right)));
  expect(catalog.find(({ type }) => type === 'Screen')).toMatchObject({
    category: 'layout',
    label: ZORA_COMPONENT_META.Screen.blueprint?.label,
  });
});
