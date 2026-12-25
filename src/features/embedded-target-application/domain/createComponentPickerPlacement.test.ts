import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';
import { createAnkhComponentPicker } from '@ankhorage/templates/authoring';

import manifest from '@/ankh.manifest';

import { createTemplateManifestMutationExecutor } from '../application/createTemplateManifestMutationExecutor';
import { TREE_MUTATION_CAPABILITIES } from '../constants/authoringMutation';

import { createComponentPickerPlacement } from './createComponentPickerPlacement';

const screenId = 'studio-workspace';
const { root } = manifest.screens['studio-workspace'];
const childCount = root.children?.length ?? 0;
const scope = { projectId: 'studio-project', revisionId: 'revision-1' };

test('appends to the selected node on its canonical screen under an unused identity', () => {
  expect(createComponentPickerPlacement(manifest, { nodeId: root.id })).toEqual({
    index: childCount,
    nodeId: 'node-1',
    parentId: root.id,
    screenId,
  });
});

test('offers no destination without one resolvable selection', () => {
  expect(createComponentPickerPlacement(manifest, {})).toBeUndefined();
  expect(createComponentPickerPlacement(manifest, { nodeId: 'missing' })).toBeUndefined();
  expect(
    createComponentPickerPlacement(manifest, { nodeId: root.id, screenId: 'missing' }),
  ).toBeUndefined();
});

test('skips an identity that a retained binding still claims', () => {
  const bound: AppManifest = {
    ...manifest,
    dataBindings: { 'node-1': { componentId: 'node-1', componentType: 'Text' } },
  };
  expect(createComponentPickerPlacement(bound, { nodeId: root.id })?.nodeId).toBe('node-2');
});

test('inserts the published selection and refreshes the identity for the next one', async () => {
  const first = await insertCard(manifest);
  const second = await insertCard(first);

  expect(second.screens['studio-workspace'].root.children?.slice(childCount)).toMatchObject([
    { id: 'node-1', type: 'Card' },
    { id: 'node-2', type: 'Card' },
  ]);
});

/*** Press the published Card item and apply its literal request through the Templates executor. */
async function insertCard(draft: AppManifest) {
  const placement = createComponentPickerPlacement(draft, { nodeId: root.id });
  const picker = createAnkhComponentPicker({
    search: { capability: 'studio.authoring.component-search.update', value: '' },
    mutation: {
      capability: TREE_MUTATION_CAPABILITIES.nodeInsert,
      input: {
        projectId: { kind: 'literal', value: scope.projectId },
        revisionId: { kind: 'literal', value: scope.revisionId },
      },
    },
    ...(placement === undefined ? {} : { placement }),
  });
  const target = picker.bindings['ankh-component-picker-item-Card'].events?.press[0].target;
  if (target === undefined || !('input' in target)) throw new Error('Expected a Card binding.');

  const updated: AppManifest[] = [];
  const execute = createTemplateManifestMutationExecutor({
    ...scope,
    manifest: draft,
    onManifestChange: (next) => updated.push(next),
  });
  const result = await execute({
    capability: target.capability,
    input: Object.fromEntries(
      Object.entries(target.input ?? {}).map(([key, expression]) => [
        key,
        Reflect.get(expression, 'value'),
      ]),
    ),
  });
  expect(result).toEqual({ data: null, ok: true });
  expect(updated).toHaveLength(1);
  return updated[0];
}
