import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';

import { resolveInlineContentSlot } from './resolveInlineContentSlot';

const screenId = 'studio-workspace';

test.each([
  ['studio-description', 'text', 'children'],
  ['studio-heading', 'text', 'children'],
  ['create-project-card', 'title', 'title'],
  ['create-project', 'children', 'children'],
])('maps %s to its shared literal content slot', (nodeId, property, renderProperty) => {
  expect(resolveInlineContentSlot(manifest, { nodeId, screenId })).toMatchObject({
    property,
    renderProperty,
  });
});

test('fails closed for non-authorable, missing and wrong-screen targets', () => {
  expect(resolveInlineContentSlot(manifest, { nodeId: 'project-name', screenId })).toBeUndefined();
  expect(resolveInlineContentSlot(manifest, { nodeId: 'missing', screenId })).toBeUndefined();
  expect(
    resolveInlineContentSlot(manifest, { nodeId: 'selected-template-name', screenId }),
  ).toBeUndefined();
  expect(
    resolveInlineContentSlot(manifest, { nodeId: 'studio-heading', screenId: 'studio-project' }),
  ).toBeUndefined();
});

test('fails closed when the content slot is bound', () => {
  const bound = {
    ...manifest,
    dataBindings: {
      ...manifest.dataBindings,
      headingBinding: {
        ...Object.values(manifest.dataBindings ?? {})[0],
        componentId: 'studio-heading',
        props: { text: { source: 'literal', value: 'bound' } },
      },
    },
  } as unknown as typeof manifest;

  expect(resolveInlineContentSlot(bound, { nodeId: 'studio-heading', screenId })).toBeUndefined();
});
