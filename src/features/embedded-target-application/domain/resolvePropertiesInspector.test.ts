import { updateManifestUiNodeProperty } from '@ankhorage/templates/authoring';
import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';

import { resolvePropertiesInspector } from './resolvePropertiesInspector';

test('projects an editable screen-qualified node into serializable inspector data', () => {
  expect(
    resolvePropertiesInspector(
      manifest,
      { nodeId: 'embedded-target-properties-selection', screenId: 'studio-properties-inspector' },
      'studio-properties-inspector',
    ),
  ).toEqual({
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
    screenId: 'studio-properties-inspector',
    title: 'Text (embedded-target-properties-selection)',
  });
});

test('updates a screen-qualified literal property through the published Templates mutation', () => {
  const updated = updateManifestUiNodeProperty(manifest, {
    nodeId: 'embedded-target-properties-title',
    screenId: 'studio-properties-inspector',
    property: 'text',
    value: 'Updated properties',
  });

  expect(updated.status).toBe('updated');
  if (updated.status === 'updated') {
    expect(updated.resolved.node.props?.text).toBe('Updated properties');
  }
});

test('uses the selected screen to resolve duplicate component IDs', () => {
  const duplicateManifest = {
    ...manifest,
    screens: {
      ...manifest.screens,
      duplicate: { ...manifest.screens['studio-properties-inspector'], id: 'duplicate' },
    },
  };

  expect(
    resolvePropertiesInspector(
      duplicateManifest,
      { nodeId: 'embedded-target-properties-selection', screenId: 'studio-properties-inspector' },
      'studio-properties-inspector',
    ),
  ).toEqual({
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
    screenId: 'studio-properties-inspector',
    title: 'Text (embedded-target-properties-selection)',
  });

  const updated = updateManifestUiNodeProperty(duplicateManifest, {
    nodeId: 'embedded-target-properties-title',
    screenId: 'studio-properties-inspector',
    property: 'text',
    value: 'Updated properties',
  });

  expect(updated.status).toBe('updated');
  if (updated.status === 'updated') {
    expect(updated.resolved.screenId).toBe('studio-properties-inspector');
    expect(updated.manifest.screens.duplicate.root.children?.[0]?.props?.text).toBe('Properties');
  }
});

test('preserves Templates bound-property protection for the selected screen', () => {
  const updated = updateManifestUiNodeProperty(manifest, {
    nodeId: 'embedded-target-properties-selection',
    screenId: 'studio-properties-inspector',
    property: 'text',
    value: 'Replaced',
  });

  expect(updated).toMatchObject({
    diagnostics: [
      {
        code: 'bound-property',
        nodeId: 'embedded-target-properties-selection',
      },
    ],
    status: 'rejected',
  });
});

test('rejects a selection from a screen that is no longer rendered', () => {
  expect(
    resolvePropertiesInspector(
      manifest,
      { nodeId: 'embedded-target-properties-selection', screenId: 'studio-properties-inspector' },
      'studio-workspace',
    ),
  ).toEqual({
    diagnostics: [
      'Select a component in the currently rendered target screen to edit its properties.',
    ],
    nodeId: null,
    properties: [],
    screenId: null,
    title: 'Selection is stale.',
  });
});
