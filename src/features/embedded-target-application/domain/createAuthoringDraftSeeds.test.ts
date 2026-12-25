import { expect, test } from 'bun:test';

import { resolveManifestUiNode } from '@ankhorage/templates/authoring';

import manifest from '@/ankh.manifest';

import { createAuthoringDraftSeeds } from './createAuthoringDraftSeeds';

test('initializes drafts only from manifest values and published owner defaults', () => {
  const resolution = resolveManifestUiNode(manifest, 'create-project');
  if (resolution.status !== 'resolved') throw new Error('Expected the fixture node.');
  const { node } = resolution.resolved;
  const seeds = createAuthoringDraftSeeds(manifest, node);
  const children = String(node.props?.children);

  expect(seeds.properties).toEqual({ children });
  expect(seeds.propBindings.children).toEqual({
    value: { kind: 'literal', value: children },
  });
  expect(seeds.propBindings.orientation).toEqual({
    value: { kind: 'literal', value: 'horizontal' },
  });
  expect(seeds.propBindings.disabled).toBeUndefined();
  expect(Object.keys(seeds.eventBindings)).toEqual(['press']);
});

test('initializes a prop binding draft from the existing binding', () => {
  const resolution = resolveManifestUiNode(manifest, 'create-project');
  if (resolution.status !== 'resolved') throw new Error('Expected the fixture node.');
  const { node } = resolution.resolved;
  const binding = {
    value: { kind: 'state' as const, path: { kind: 'literal' as const, value: ['a'] } },
  };
  const seeds = createAuthoringDraftSeeds(
    {
      ...manifest,
      dataBindings: {
        [node.id]: { componentId: node.id, componentType: node.type, props: { children: binding } },
      },
    },
    node,
  );

  expect(seeds.propBindings.children).toEqual(binding);
});
