import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';
import { createRuntimeMemoryStateAdapter, resolveBindingInputMapSync } from '@ankhorage/runtime';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import { readBindingInvocation } from '@/utils/readBindingInvocation';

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

test('declares the Package Updater through the authorized APM host operations', () => {
  const api = manifest.infra.apis?.['studio-workspace'];
  const project = manifest.screens['studio-project'];
  if (api === undefined) throw new Error('Expected Studio workspace manifest.');

  expect(findNode(project.root, 'studio-editor-tools-content')?.children).toContainEqual({
    id: 'package-updater',
    type: 'PackageUpdater',
  });
  expect(api.endpoints['project-update-status'].operations['apm.status']).toMatchObject({
    method: 'GET',
    path: '/projects/:projectId/updates/status',
  });
  expect(api.endpoints['project-update-plan'].operations['apm.plan']).toMatchObject({
    method: 'POST',
    path: '/projects/:projectId/updates/plan',
  });
  expect(api.endpoints['project-update-apply'].operations['apm.apply']).toMatchObject({
    method: 'POST',
    path: '/projects/:projectId/updates/apply',
  });
  expect(api.endpoints['project-update-verify'].operations['apm.verify']).toMatchObject({
    method: 'POST',
    path: '/projects/:projectId/updates/verify',
  });
});

test('composes the Projects and Templates owner data into the workspace catalog', () => {
  const workspace = manifest.screens['studio-workspace'];
  const bindings = manifest.dataBindings;
  if (bindings === undefined) throw new Error('Expected workspace data bindings.');

  expect(workspace.dataLoaders).toEqual([
    {
      capability: 'api.studio-workspace.templates.list',
      input: { category: readState('templateCategory'), query: readState('templateSearch') },
      result: 'templates',
    },
    {
      capability: 'api.studio-workspace.templates.list',
      input: { distinct: { kind: 'literal', value: 'category' } },
      result: 'templateCategories',
    },
    {
      capability: 'api.studio-workspace.projects.list',
      input: { query: readState('projectSearch') },
      result: 'projects',
    },
  ]);
  expect(findNode(workspace.root, 'templates-rail')).toMatchObject({
    repeat: {
      itemAlias: 'template',
      keyPath: 'slug',
      source: { capability: 'api.studio-workspace.templates.list', result: 'templates' },
    },
    type: 'ContentRail',
    children: [{ id: 'template-card' }],
  });
  expect(findNode(workspace.root, 'projects-list')).toMatchObject({
    repeat: {
      itemAlias: 'project',
      keyPath: 'id',
      source: { capability: 'api.studio-workspace.projects.list', result: 'projects' },
    },
    type: 'Grid',
  });
  expect(bindings['template-card'].props).toEqual({
    description: {
      value: { capability: 'context.template', path: 'categoryLabel' },
    },
    title: { value: { capability: 'context.template', path: 'name' } },
  });
  expect(bindings['project-revision'].props?.text.value).toEqual({
    fallback: { kind: 'literal', value: 'No draft revision is currently available.' },
    kind: 'fallback',
    value: {
      kind: 'string',
      parts: [
        { kind: 'literal', value: 'Draft revision: ' },
        { capability: 'context.project', path: 'revisionId' },
      ],
    },
  });
  expect(bindings['selected-template-preview'].props?.title.value).toEqual({
    fallback: { kind: 'literal', value: 'Choose a published template' },
    kind: 'fallback',
    value: {
      kind: 'string',
      parts: [
        { kind: 'literal', value: 'Selected template: ' },
        { capability: 'state.selectedTemplate', path: 'name' },
      ],
    },
  });
  expect(bindings['template-select'].events?.press[1]).toMatchObject({
    target: {
      capability: 'api.studio-workspace.templates.inspect',
      result: 'templatePreview',
    },
  });
  expect(findNode(workspace.root, 'template-artifact-preview')).toMatchObject({
    props: { preview: true, resultSlot: 'templatePreview' },
    type: 'EmbeddedTargetApplication',
  });
});

test('searches published templates and persists only the selected project identity', () => {
  expect(manifest.state).toEqual({
    persistence: { paths: ['workspace.currentProject'] },
    provider: 'legend',
  });
  expect(manifest.localStores).toEqual({
    consumers: { state: { protection: 'ordinary', store: 'app-state' } },
    stores: {
      'app-state': {
        protection: 'ordinary',
        providers: { web: { provider: 'indexed-db' } },
      },
    },
  });

  const bindings = manifest.dataBindings;
  if (bindings === undefined) throw new Error('Expected workspace data bindings.');
  expect(bindings['template-search'].events?.valueChange[1]).toEqual({
    target: {
      capability: 'api.studio-workspace.templates.list',
      input: {
        category: readState('templateCategory'),
        query: { capability: 'searchInput.valueChange', path: 'payload.value' },
      },
      result: 'templates',
    },
  });
  expect(bindings['project-open'].events?.press[1]).toEqual({
    target: {
      capability: 'state.set',
      input: {
        path: { kind: 'literal', value: 'workspace.currentProject' },
        value: {
          capability: 'api.studio-workspace.projects.read',
          path: 'id',
          result: 'selectedProject',
        },
      },
    },
  });
});

test('requires confirmation before deleting a project and refreshes only after owner success', () => {
  const bindings = manifest.dataBindings;
  const workspace = manifest.screens['studio-workspace'];
  const workspaceApis = manifest.infra.apis;
  if (bindings === undefined || workspaceApis === undefined)
    throw new Error('Expected workspace manifest bindings and API.');
  const workspaceApi = workspaceApis['studio-workspace'];
  const workspaceChildren = workspace.root.children ?? [];

  expect(workspaceApi.endpoints.project.operations['projects.delete']).toMatchObject({
    id: 'projects.delete',
    intent: 'delete',
    method: 'DELETE',
    path: '/projects/:projectId',
  });
  expect(workspaceChildren.find(({ id }) => id === 'project-delete-confirmation')).toMatchObject({
    type: 'Modal',
  });

  const request = bindings['project-delete-request'];
  const confirm = bindings['project-delete-confirm'];
  const cancel = bindings['project-delete-cancel'];
  const requestEvents = request.events?.press;
  const confirmEvents = confirm.events?.press;
  if (requestEvents === undefined || confirmEvents === undefined)
    throw new Error('Expected delete request and confirmation bindings.');

  expect(requestEvents.map(({ target }) => readBindingInvocation(target)?.capability)).toEqual([
    'state.set',
    'state.set',
  ]);
  expect(
    cancel.events?.press.map(({ target }) => readBindingInvocation(target)?.capability),
  ).toEqual(['state.delete', 'state.set']);
  expect(confirmEvents[0]).toMatchObject({
    target: { capability: 'api.studio-workspace.projects.delete', result: 'deletedProject' },
    when: { operator: 'exists' },
  });
  expect(confirmEvents[1]).toMatchObject({
    target: { capability: 'api.studio-workspace.projects.list', result: 'projects' },
    when: {
      operator: 'exists',
      source: { capability: 'api.studio-workspace.projects.delete', result: 'deletedProject' },
    },
  });
  expect(confirmEvents[2]).toMatchObject({
    target: { capability: 'state.delete' },
    when: {
      operator: 'eq',
      source: { capability: 'state.workspace.currentProject' },
      value: {
        capability: 'api.studio-workspace.projects.delete',
        path: 'id',
        result: 'deletedProject',
      },
    },
  });

  const [deleteEvent] = confirmEvents;
  const deleteInput = readBindingInvocation(deleteEvent.target)?.input;
  if (deleteInput === undefined) throw new Error('Expected deletion operation input.');
  const stateAdapter = createRuntimeMemoryStateAdapter();
  stateAdapter.set(['workspace', 'projectPendingDeletion'], 'reeda');
  expect(resolveBindingInputMapSync(deleteInput, { stateAdapter })).toEqual({
    projectId: 'reeda',
  });
});

test('restores a selected immutable revision with the current draft as its compare-and-swap pointer', () => {
  const restoreBinding = manifest.dataBindings?.['project-revision-restore'];
  if (restoreBinding === undefined) throw new Error('Expected the revision restore binding.');
  const restoreEvent = restoreBinding.events?.press[0];
  const restoreInput = restoreEvent && readBindingInvocation(restoreEvent.target)?.input;
  if (restoreInput === undefined) throw new Error('Expected the revision restore binding input.');

  expect(
    resolveBindingInputMapSync(restoreInput, {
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

test('materializes the selected immutable revision through the manifest history UI', () => {
  const materializeBinding = manifest.dataBindings?.['project-revision-materialize'];
  if (materializeBinding === undefined)
    throw new Error('Expected the revision materialization binding.');
  const materializeEvent = materializeBinding.events?.press[0];
  const materializeInput =
    materializeEvent && readBindingInvocation(materializeEvent.target)?.input;
  if (materializeInput === undefined)
    throw new Error('Expected the revision materialization binding input.');

  expect(
    resolveBindingInputMapSync(materializeInput, {
      context: { revision: { id: 'revision-1' } },
      resultSlots: { openProject: { id: 'reeda' } },
    }),
  ).toEqual({ projectId: 'reeda', revisionId: 'revision-1' });
});

test('saves the current embedded target manifest with the loaded revision', () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const editedManifest = { screens: [{ id: 'reeda', title: 'Good morning, Maya!!' }] };
  const saveBinding = manifest.dataBindings?.['save-project'];
  if (saveBinding === undefined) throw new Error('Expected the save-project binding.');
  const saveEvent = saveBinding.events?.press[0];
  const saveInput = saveEvent && readBindingInvocation(saveEvent.target)?.input;
  if (saveInput === undefined) throw new Error('Expected the save-project binding input.');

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
  const saveInput = saveEvent && readBindingInvocation(saveEvent.target)?.input;
  if (saveInput === undefined) throw new Error('Expected the save-project binding input.');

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

test('binds workspace events only to events the published components emit', () => {
  const workspace = manifest.screens['studio-workspace'];
  const undeclared = Object.entries(manifest.dataBindings ?? {}).flatMap(([nodeId, binding]) => {
    const node = findNode(workspace.root, nodeId);
    if (node === undefined) return [];
    const declared = Object.keys(
      Object.entries(ZORA_COMPONENT_META).find(([type]) => type === node.type)?.[1].events ?? {},
    );
    return Object.keys(binding.events ?? {})
      .filter((event) => !declared.includes(event))
      .map((event) => `${nodeId}.${event}`);
  });

  expect(undeclared).toEqual([]);
});

test('switches between the Projects and Templates tabs through workspace state', () => {
  const bindings = manifest.dataBindings;
  if (bindings === undefined) throw new Error('Expected workspace data bindings.');

  for (const nodeId of [
    'workspace-create-project',
    'workspace-open-templates',
    'choose-template',
  ]) {
    expect(new Map(Object.entries(bindings)).get(nodeId)?.events?.press).toEqual([
      {
        target: {
          capability: 'state.set',
          input: {
            path: { kind: 'literal', value: 'workspaceView' },
            value: { kind: 'literal', value: 'templates' },
          },
        },
      },
    ]);
  }
  expect(bindings['workspace-tabs'].props?.value.value).toEqual({
    fallback: { kind: 'literal', value: 'projects' },
    kind: 'fallback',
    value: { capability: 'state.workspaceView' },
  });
});

/*** Find one authored node anywhere below a screen root. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  return node.children?.map((child) => findNode(child, id)).find((found) => found !== undefined);
}

/*** Describe the authored input expression that reads one state entry. */
function readState(path: string) {
  return { kind: 'state' as const, path: { kind: 'literal' as const, value: path } };
}
