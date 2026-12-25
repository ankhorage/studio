import { expect, test } from 'bun:test';

import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';

import { COMPONENT_SEARCH_CAPABILITY } from '../constants/authoringMutation';

import { createComponentSearchExecutor } from './createComponentSearchExecutor';

const statePath = ['workspace', 'authoring', 'project', 'revision', 'component-search'];
const request = { projectId: 'project', revisionId: 'revision', value: 'card' };

test('stores the query of the active project revision', async () => {
  const { execute, stateAdapter } = create();

  expect(await execute({ capability: COMPONENT_SEARCH_CAPABILITY, input: request })).toEqual({
    data: null,
    ok: true,
  });
  expect(stateAdapter.get<string>(statePath)).toMatchObject({ data: 'card', ok: true });
});

test('rejects a stale scope or malformed query without writing state', async () => {
  const { execute, stateAdapter } = create();
  const requests = [
    { ...request, projectId: 'other' },
    { ...request, revisionId: 'stale' },
    { ...request, value: 1 },
  ];

  for (const input of requests) {
    expect(await execute({ capability: COMPONENT_SEARCH_CAPABILITY, input })).toMatchObject({
      diagnostics: [{ code: 'invalid-input' }],
      ok: false,
    });
  }
  expect(stateAdapter.get<string>(statePath)).not.toMatchObject({ data: 'card' });
});

test('delegates every other capability and fails closed without authority', async () => {
  const { execute } = create();

  expect(await execute({ capability: 'templates.manifest.node.insert' })).toMatchObject({
    diagnostics: [{ code: 'missing-adapter' }],
    ok: false,
  });
});

/*** Compose one search capability over a fresh Runtime state adapter. */
function create() {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  return {
    execute: createComponentSearchExecutor({
      baseExecutor: undefined,
      projectId: 'project',
      revisionId: 'revision',
      stateAdapter,
      statePath,
    }),
    stateAdapter,
  };
}
