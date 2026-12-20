import { createRuntimeMemoryStateAdapter, resolveBindingInputMapSync } from '@ankhorage/runtime';
import { expect, test } from 'bun:test';

import manifest from './ankh.manifest';

test('declares the approved M3 project chapter routes in canonical order', () => {
  expect(manifest.navigator.routes).toEqual([
    { name: 'index', path: '/', screenId: 'studio-workspace' },
    {
      expoRouterPath: 'projects/[projectId]',
      name: 'project-studio',
      path: '/projects/[projectId]',
      screenId: 'studio-project',
    },
    {
      expoRouterPath: 'projects/[projectId]/build',
      name: 'project-build',
      path: '/projects/[projectId]/build',
      screenId: 'studio-build',
    },
    {
      expoRouterPath: 'projects/[projectId]/release',
      name: 'project-release',
      path: '/projects/[projectId]/release',
      screenId: 'studio-release',
    },
    {
      expoRouterPath: 'projects/[projectId]/operate',
      name: 'project-operate',
      path: '/projects/[projectId]/operate',
      screenId: 'studio-operate',
    },
    {
      expoRouterPath: 'projects/[projectId]/process-engine',
      name: 'project-process-engine',
      path: '/projects/[projectId]/process-engine',
      screenId: 'studio-process-engine',
    },
  ]);
});

test('keeps lifecycle chapters explicit and unavailable until their owning capabilities exist', () => {
  expect([
    manifest.screens['studio-build'].description,
    manifest.screens['studio-release'].description,
    manifest.screens['studio-operate'].description,
    manifest.screens['studio-process-engine'].description,
  ]).toEqual([
    'Build is not configured for this project.',
    'Release is not configured for this project.',
    'Operate is not configured for this project.',
    'Process Engine is not configured for this project.',
  ]);
});

test('loads the Studio project and its immutable revision history through Projects operations', () => {
  expect(manifest.screens['studio-project'].dataLoaders).toEqual([
    {
      capability: 'api.studio-workspace.projects.list',
      result: 'projects',
    },
    {
      capability: 'api.studio-workspace.projects.read',
      input: {
        projectId: {
          capability: 'navigator.route',
          path: 'params.projectId',
        },
      },
      result: 'openProject',
    },
    {
      capability: 'api.studio-workspace.projects.reload',
      input: {
        projectId: {
          capability: 'navigator.route',
          path: 'params.projectId',
        },
      },
      result: 'projectHistory',
    },
  ]);
  expect([
    manifest.screens['studio-build'].dataLoaders,
    manifest.screens['studio-release'].dataLoaders,
    manifest.screens['studio-operate'].dataLoaders,
    manifest.screens['studio-process-engine'].dataLoaders,
  ]).toEqual([undefined, undefined, undefined, undefined]);
});

test('restores a selected immutable revision with the current draft as its compare-and-swap pointer', () => {
  const restoreBinding = manifest.dataBindings?.['project-revision-restore'];
  if (restoreBinding === undefined) throw new Error('Expected the revision restore binding.');
  const restoreEvent = restoreBinding.events?.press[0];
  if (restoreEvent?.target.input === undefined)
    throw new Error('Expected the revision restore binding input.');

  expect(
    resolveBindingInputMapSync(restoreEvent.target.input, {
      context: { revision: { id: 'revision-1' } },
      resultSlots: {
        openProject: { id: 'reeda', manifest: { draft: { revisionId: 'revision-2' } } },
      },
    }),
  ).toEqual({
    body: { expectedRevisionId: 'revision-2', revisionId: 'revision-1' },
    projectId: 'reeda',
  });
});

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
