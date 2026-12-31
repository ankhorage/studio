import { expect, test } from 'bun:test';

import {
  type AppManifest,
  type EventBinding,
  parseAppManifest,
  type SerializableValue,
  type UiNode,
} from '@ankhorage/contracts';
import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';

import manifest from '@/ankh.manifest';
import type { AuthoringDraft } from '@/types/authoringDraft';

import { DRAFT_MUTATION_CAPABILITY } from '../constants/authoringMutation';
import { createAuthoringDraftContext } from '../domain/createAuthoringDraftContext';
import { createAuthoringDraftPath } from '../domain/createAuthoringDraftPath';
import { createAuthoringDraftSeeds } from '../domain/createAuthoringDraftSeeds';
import { createLiveAuthoringConfiguration } from '../domain/createLiveAuthoringConfiguration';
import { reconcileAuthoringDraft } from '../domain/reconcileAuthoringDraft';

import { createAuthoringDraftExecutor } from './createAuthoringDraftExecutor';
import { createTemplateManifestMutationExecutor } from './createTemplateManifestMutationExecutor';

const projectId = 'studio-project';
const revisionId = 'revision-1';
const nodeId = 'create-project';
const request = { eventName: 'press', nodeId, projectId, revisionId };

const search: EventBinding = {
  target: {
    query: { capability: 'runtime.event.value' },
    result: 'search',
    identity: { field: 'id' },
    rules: [
      {
        id: 'any',
        providers: [
          {
            id: 'projects',
            capability: 'api.studio-workspace.projects.list',
            fields: { id: 'projectId' },
            input: { query: { capability: 'runtime.search.query' } },
          },
        ],
      },
    ],
  },
};
const continuation: EventBinding = { target: { continueSearch: 'search' } };

test('edits a drafted federated search and keeps it through submission and reload', async () => {
  const resolution = resolveManifestUiNode(manifest, nodeId);
  if (resolution.status !== 'resolved') throw new Error('Expected the fixture node.');
  const { node, screenId } = resolution.resolved;
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const statePath = createAuthoringDraftPath(projectId, revisionId, screenId, nodeId);
  stateAdapter.set(statePath, {
    ...reconcileAuthoringDraft(undefined, createAuthoringDraftSeeds(manifest, node)),
    eventBindings: { press: search as unknown as SerializableValue },
  });
  const execute = createAuthoringDraftExecutor({
    manifest,
    node,
    projectId,
    revisionId,
    screenId,
    stateAdapter,
  });

  expect(
    await execute({
      capability: DRAFT_MUTATION_CAPABILITY,
      input: {
        ...request,
        screenId,
        draftPath: [...statePath, 'eventBindings', 'press'],
        kind: 'set',
        path: ['target', 'result'],
        value: 'omnibox',
      },
    }),
  ).toMatchObject({ ok: true });
  const draft = stateAdapter.get<AuthoringDraft>(statePath);
  const binding = draft.ok ? draft.data?.eventBindings.press : undefined;
  expect(binding).toEqual({ target: { ...search.target, result: 'omnibox' } } as never);

  const reloaded = await mutate(manifest, 'append', { binding: binding ?? null, screenId });

  expect(reloaded.dataBindings?.['create-project']?.events?.press.at(-1)).toEqual(binding as never);
});

test('starts a federated search and continuation from an ordinary draft with result mappings', async () => {
  const resolution = resolveManifestUiNode(manifest, nodeId);
  if (resolution.status !== 'resolved') throw new Error('Expected the fixture node.');
  const { node, screenId } = resolution.resolved;
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const statePath = createAuthoringDraftPath(projectId, revisionId, screenId, nodeId);
  stateAdapter.set(
    statePath,
    reconcileAuthoringDraft(undefined, createAuthoringDraftSeeds(manifest, node)),
  );
  const execute = createAuthoringDraftExecutor({
    manifest,
    node,
    projectId,
    revisionId,
    screenId,
    stateAdapter,
  });
  const set = (path: readonly string[], value: SerializableValue) =>
    execute({
      capability: DRAFT_MUTATION_CAPABILITY,
      input: {
        ...request,
        screenId,
        draftPath: [...statePath, 'eventBindings', 'press'],
        kind: 'set',
        path,
        value,
      },
    });
  const drafted = () => {
    const draft = stateAdapter.get<AuthoringDraft>(statePath);
    return draft.ok ? draft.data?.eventBindings.press : undefined;
  };

  // The values ZORA writes when the published "Federated search" choice is selected.
  const started = { identity: { field: '' }, query: { kind: 'literal', value: '' } };
  expect(await set(['target'], { ...started, result: '', rules: [] })).toMatchObject({ ok: true });
  for (const [path, value] of [
    [['target', 'query'], { kind: 'literal', value: 'ada' }],
    [['target', 'result'], 'search'],
    [['target', 'identity', 'field'], 'id'],
    [['target', 'rules'], (search.target as { rules: unknown }).rules as SerializableValue],
  ] as const) {
    expect(await set(path, value)).toMatchObject({ ok: true });
  }
  const authored = {
    target: { ...search.target, query: { kind: 'literal', value: 'ada' } },
  } as EventBinding;
  expect(drafted()).toEqual(authored as never);
  const searched = await mutate(manifest, 'append', { binding: drafted() ?? null, screenId });
  expect(searched.dataBindings?.['create-project']?.events?.press.at(-1)).toEqual(
    authored as never,
  );

  expect(await set(['target'], { continueSearch: '' })).toMatchObject({ ok: true });
  expect(await set(['target', 'continueSearch'], 'search')).toMatchObject({ ok: true });
  const continued = await mutate(searched, 'append', { binding: drafted() ?? null, screenId });
  expect(continued.dataBindings?.['create-project']?.events?.press.at(-1)).toEqual(
    continuation as never,
  );

  // The query result mapping is a read source only, never an event target.
  expect(await set(['target'], { capability: 'runtime.search.query' })).toMatchObject({
    ok: false,
  });
});

test('projects the authoring surfaces for a scheduled search', () => {
  const resolution = resolveManifestUiNode(manifest, nodeId);
  if (resolution.status !== 'resolved') throw new Error('Expected the fixture node.');
  const scheduled = {
    target: { ...search.target, schedule: { delayMs: 300, kind: 'debounce' } },
  } as EventBinding;
  const authored: AppManifest = {
    ...manifest,
    dataBindings: {
      ...manifest.dataBindings,
      [nodeId]: { componentId: nodeId, events: { press: [scheduled] } },
    },
  };

  const configuration = createLiveAuthoringConfiguration(
    authored,
    projectId,
    revisionId,
    { nodeId, screenId: resolution.resolved.screenId },
    true,
  );

  expect(configuration.screens.bindings).toBeDefined();
});

test('reorders authored search actions without rewriting their declarations', async () => {
  const scheduled = {
    target: { ...search.target, schedule: { delayMs: 300, kind: 'debounce' } },
  } as EventBinding;
  const authored: AppManifest = {
    ...manifest,
    dataBindings: {
      ...manifest.dataBindings,
      [nodeId]: { componentId: nodeId, events: { press: [scheduled, continuation] } },
    },
  };

  const reloaded = await mutate(authored, 'move', { sourceIndex: 1, destinationIndex: 0 });

  expect(reloaded.dataBindings?.['create-project']?.events?.press).toEqual([
    continuation,
    scheduled,
  ]);
});

test('offers the released input, search slot and clearable select facilities', () => {
  const nodes: UiNode[] = [
    { id: 'owner-text-input', type: 'TextInput' },
    { id: 'owner-app-bar', type: 'AppBar' },
    { id: 'owner-select', type: 'Select' },
  ];
  const [screen] = Object.values(manifest.screens);
  const project: AppManifest = {
    ...manifest,
    screens: {
      ...manifest.screens,
      [screen.id]: { ...screen, root: { ...screen.root, children: nodes } },
    },
  };
  const offered = (node: UiNode) => {
    const drafts = reconcileAuthoringDraft(undefined, createAuthoringDraftSeeds(project, node));
    const { authoringInputs } = createLiveAuthoringConfiguration(
      project,
      projectId,
      revisionId,
      { nodeId: node.id, screenId: screen.id },
      true,
      createAuthoringDraftContext(drafts, ['draft']),
    );
    return authoringInputs
      .filter(({ availability }) => availability === 'available')
      .map(({ name, operation }) => `${operation}:${name}`);
  };
  const [textInput, appBar, select] = nodes;

  expect(parseAppManifest(project).ok).toBe(true);
  expect(offered(textInput)).toContain('bindingEventAppend:clear');
  expect(offered(appBar)).toContain('bindingEventAppend:searchExpandedChange');
  expect(offered(select)).toContain('instancePropertyUpdate:clearable');
});

/*** Apply one published binding event mutation and reload the manifest from its serialized form. */
async function mutate(
  source: AppManifest,
  operation: 'append' | 'move',
  input: Readonly<Record<string, EventBinding | SerializableValue>>,
): Promise<AppManifest> {
  const updated: AppManifest[] = [];
  const submit = createTemplateManifestMutationExecutor({
    manifest: source,
    onManifestChange: (next) => updated.push(next),
    projectId,
    revisionId,
  });
  expect(
    await submit({
      capability: `templates.manifest.binding.event.${operation}`,
      input: { ...request, ...input },
    }),
  ).toMatchObject({ ok: true });
  const reloaded = parseAppManifest(JSON.parse(JSON.stringify(updated[0])) as unknown);
  if (!reloaded.ok) throw new Error('Expected the authored manifest to reload.');
  return reloaded.manifest;
}
