import { expect, test } from 'bun:test';

import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';

import {
  LAYER_TREE_CAPABILITIES,
  TREE_MUTATION_CAPABILITIES,
} from '../constants/authoringMutation';

import { createLayerTreeExecutor } from './createLayerTreeExecutor';

const expansionPath = [
  'workspace',
  'authoring',
  'project',
  'revision',
  'layer-tree-expansion',
  's',
];
const scope = { projectId: 'project', revisionId: 'revision' };

test('replaces the single selection with the newly activated node', async () => {
  const { execute, selections } = create('first');

  for (const selectedIds of [['second'], ['first', 'second'], []]) {
    expect(
      await execute({
        capability: LAYER_TREE_CAPABILITIES.selection,
        input: { ...scope, selectedIds },
      }),
    ).toEqual({ data: null, ok: true });
  }
  expect(selections).toEqual(['second', 'second', undefined]);
});

test('stores the expansion of the active project revision', async () => {
  const { execute, stateAdapter } = create();
  const input = { ...scope, expandedIds: ['root'] };

  expect(await execute({ capability: LAYER_TREE_CAPABILITIES.expansion, input })).toEqual({
    data: null,
    ok: true,
  });
  expect(stateAdapter.get<string[]>(expansionPath)).toMatchObject({ data: ['root'], ok: true });
});

test('rejects a stale scope or malformed identities without changing state', async () => {
  const { execute, selections, stateAdapter } = create();
  const requests = [
    { ...scope, projectId: 'other' },
    { ...scope, revisionId: 'stale' },
    { ...scope, expandedIds: 'root', selectedIds: 'root' },
  ];

  for (const request of requests) {
    for (const capability of Object.values(LAYER_TREE_CAPABILITIES)) {
      const input = { expandedIds: ['root'], selectedIds: ['root'], ...request };
      expect(await execute({ capability, input })).toMatchObject({
        diagnostics: [{ code: 'invalid-input' }],
        ok: false,
      });
    }
  }
  expect(selections).toEqual([]);
  expect(stateAdapter.get<string[]>(expansionPath)).not.toMatchObject({ data: ['root'] });
});

test('delegates every other capability and fails closed without authority', async () => {
  const { execute } = create();

  expect(await execute({ capability: TREE_MUTATION_CAPABILITIES.nodeRemove })).toMatchObject({
    diagnostics: [{ code: 'missing-adapter' }],
    ok: false,
  });
});

/*** Compose the layer capabilities over a fresh Runtime state adapter. */
function create(selectedComponentId?: string) {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const selections: (string | undefined)[] = [];
  return {
    execute: createLayerTreeExecutor({
      ...scope,
      baseExecutor: undefined,
      expansionPath,
      onSelectionChange: (id) => selections.push(id),
      selectedComponentId,
      stateAdapter,
    }),
    selections,
    stateAdapter,
  };
}
