import { updateManifestUiNodeProperty } from '@ankhorage/templates/authoring';
import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';

import { resolvePropertiesInspector } from './resolvePropertiesInspector';

test('projects an editable uniquely identified node into serializable inspector data', () => {
  expect(resolvePropertiesInspector(manifest, 'embedded-target-properties-selection')).toEqual({
    diagnostics: ['Resolved at screens.studio-properties-inspector.root.children[1].'],
    nodeId: 'embedded-target-properties-selection',
    properties: [
      {
        disabled: true,
        label: 'Text',
        name: 'text',
        value: 'Select a component to edit its properties.',
      },
      { disabled: false, label: 'i18n key', name: 'i18nKey', value: '' },
    ],
    title: 'Text (embedded-target-properties-selection)',
  });
});

test('updates a uniquely identified literal property through the published Templates mutation', () => {
  const updated = updateManifestUiNodeProperty(manifest, {
    nodeId: 'embedded-target-properties-title',
    property: 'text',
    value: 'Updated properties',
  });

  expect(updated.status).toBe('updated');
  if (updated.status === 'updated') {
    expect(updated.resolved.node.props?.text).toBe('Updated properties');
  }
});

test('keeps duplicate component IDs unresolved with the Templates diagnostic', () => {
  const duplicateManifest = {
    ...manifest,
    screens: {
      ...manifest.screens,
      duplicate: { ...manifest.screens['studio-properties-inspector'], id: 'duplicate' },
    },
  };

  expect(
    resolvePropertiesInspector(duplicateManifest, 'embedded-target-properties-selection'),
  ).toEqual({
    diagnostics: ['Node "embedded-target-properties-selection" occurs 2 times in this manifest.'],
    nodeId: null,
    properties: [],
    title: 'Cannot edit embedded-target-properties-selection.',
  });
});
