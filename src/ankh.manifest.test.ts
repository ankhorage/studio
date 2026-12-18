import { createRuntimeMemoryStateAdapter, resolveBindingInputMapSync } from '@ankhorage/runtime';
import { expect, test } from 'bun:test';

import manifest from './ankh.manifest';

test('saves the current embedded target manifest with the loaded revision', () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const editedManifest = { screens: [{ id: 'reeda', title: 'Good morning, Maya!!' }] };
  const saveBinding = manifest.dataBindings?.['save-project'];
  if (saveBinding === undefined) throw new Error('Expected the save-project binding.');
  const saveEvent = saveBinding.events?.press[0];
  if (saveEvent?.target.input === undefined)
    throw new Error('Expected the save-project binding input.');
  const { input: saveInput } = saveEvent.target;

  stateAdapter.set(['workspace', 'authoring', 'reeda', 'revision-1', 'manifest'], editedManifest);

  expect(
    resolveBindingInputMapSync(saveInput, {
      resultSlots: {
        openProject: {
          id: 'reeda',
          manifest: {
            draft: {
              manifest: { screens: [{ id: 'reeda', title: 'Good morning, Maya' }] },
              revisionId: 'revision-1',
            },
          },
        },
      },
      stateAdapter,
    }),
  ).toEqual({
    body: { expectedRevisionId: 'revision-1', manifest: editedManifest },
    projectId: 'reeda',
  });
});

test('uses the loaded manifest after a revision change while retaining the stale draft', () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const staleManifest = { screens: [{ id: 'reeda', title: 'Stale draft' }] };
  const loadedManifest = { screens: [{ id: 'reeda', title: 'Loaded revision' }] };
  const saveBinding = manifest.dataBindings?.['save-project'];
  if (saveBinding === undefined) throw new Error('Expected the save-project binding.');
  const saveEvent = saveBinding.events?.press[0];
  if (saveEvent?.target.input === undefined)
    throw new Error('Expected the save-project binding input.');
  const { input: saveInput } = saveEvent.target;

  stateAdapter.set(['workspace', 'authoring', 'reeda', 'revision-1', 'manifest'], staleManifest);

  expect(
    resolveBindingInputMapSync(saveInput, {
      resultSlots: {
        openProject: {
          id: 'reeda',
          manifest: { draft: { manifest: loadedManifest, revisionId: 'revision-2' } },
        },
      },
      stateAdapter,
    }),
  ).toEqual({
    body: { expectedRevisionId: 'revision-2', manifest: loadedManifest },
    projectId: 'reeda',
  });
  expect(stateAdapter.get(['workspace', 'authoring', 'reeda', 'revision-1', 'manifest'])).toEqual({
    data: staleManifest,
    ok: true,
  });
});
