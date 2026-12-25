import { expect, test } from 'bun:test';

import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';

import { createAuthoringScreenDraftPath } from '../domain/createAuthoringScreenDraftPath';

import { createAuthoringScreenDraftExecutor } from './createAuthoringScreenDraftExecutor';

const statePath = createAuthoringScreenDraftPath('project-1', 'revision-1');
const draft = { id: '', name: '', rootNodeId: '' };

test('applies a screen draft mutation only for the active project revision', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  stateAdapter.set(statePath, draft);
  const execute = createAuthoringScreenDraftExecutor({
    projectId: 'project-1',
    revisionId: 'revision-1',
    stateAdapter,
  });
  const update = (revisionId: string) =>
    execute({
      capability: 'studio.authoring.screen-draft.update',
      input: {
        draftPath: [...statePath],
        kind: 'set',
        path: ['name'],
        projectId: 'project-1',
        revisionId,
        value: 'Checkout',
      },
    });

  expect((await update('revision-2')).ok).toBe(false);
  expect(stateAdapter.get<typeof draft>(statePath)).toEqual({ data: draft, ok: true });
  expect((await update('revision-1')).ok).toBe(true);
  expect(stateAdapter.get<typeof draft>(statePath)).toEqual({
    data: { ...draft, name: 'Checkout' },
    ok: true,
  });
});
