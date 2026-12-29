import { expect, test } from 'bun:test';

import type { AppManifest, SerializableValue, StateAdapter } from '@ankhorage/contracts';
import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';

import manifest from '@/ankh.manifest';
import { SCREEN_SELECTION_CAPABILITY } from '@/features/screen-management/constants/screenSelection';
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

test('stores the owner-applied draft and submits it through the published operation', async () => {
  const { draftPath, execute, read, screenId, stateAdapter } = createHarness();

  expect(await execute(mutation({ draftPath, screenId }))).toEqual({ data: null, ok: true });
  expect(stateAdapter.get(draftPath)).toEqual({ data: 'Start here', ok: true });

  const updated: AppManifest[] = [];
  const submit = createTemplateManifestMutationExecutor({
    manifest,
    onManifestChange: (next) => updated.push(next),
    projectId,
    revisionId,
  });
  expect(
    await submit({
      capability: 'templates.manifest.instance-property.update',
      input: {
        nodeId,
        projectId,
        property: 'children',
        revisionId,
        screenId,
        value: read()?.properties.children ?? null,
      },
    }),
  ).toEqual({ data: null, ok: true });
  const result = resolveManifestUiNode(updated[0] ?? manifest, nodeId, screenId);
  expect(result.status === 'resolved' ? result.resolved.node.props?.children : undefined).toBe(
    'Start here',
  );
});

test('applies a Heading level choice and persists its numeric value', async () => {
  const headingId = 'studio-heading';
  const resolution = resolveManifestUiNode(manifest, headingId, 'studio-workspace');
  if (resolution.status !== 'resolved') throw new Error('Expected the Heading fixture.');
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const statePath = createAuthoringDraftPath(
    projectId,
    revisionId,
    resolution.resolved.screenId,
    headingId,
  );
  stateAdapter.set(
    statePath,
    reconcileAuthoringDraft(
      undefined,
      createAuthoringDraftSeeds(manifest, resolution.resolved.node),
    ),
  );
  const execute = createAuthoringDraftExecutor({
    manifest,
    node: resolution.resolved.node,
    projectId,
    revisionId,
    screenId: resolution.resolved.screenId,
    stateAdapter,
  });
  expect(
    await execute({
      capability: DRAFT_MUTATION_CAPABILITY,
      input: {
        draftPath: [...statePath, 'properties', 'level'],
        kind: 'set',
        nodeId: headingId,
        path: [],
        projectId,
        property: 'level',
        revisionId,
        screenId: resolution.resolved.screenId,
        value: 3,
      },
    }),
  ).toEqual({ data: null, ok: true });
  const draft = stateAdapter.get<AuthoringDraft>(statePath);
  if (!draft.ok || draft.data === undefined) throw new Error('Expected the updated Heading draft.');
  const updated: AppManifest[] = [];
  expect(
    await createTemplateManifestMutationExecutor({
      manifest,
      onManifestChange: (next) => updated.push(next),
      projectId,
      revisionId,
    })({
      capability: 'templates.manifest.instance-property.update',
      input: {
        nodeId: headingId,
        projectId,
        property: 'level',
        revisionId,
        screenId: resolution.resolved.screenId,
        value: draft.data.properties.level,
      },
    }),
  ).toEqual({ data: null, ok: true });
  const persisted = resolveManifestUiNode(
    updated[0] ?? manifest,
    headingId,
    resolution.resolved.screenId,
  );
  expect(persisted.status === 'resolved' ? persisted.resolved.node.props?.level : undefined).toBe(
    3,
  );
});

test('rejects draft requests outside the active project, revision, screen and node', async () => {
  const { draftPath, execute, read, screenId } = createHarness();
  const before = read();

  for (const override of [
    { projectId: 'other-project' },
    { revisionId: 'stale' },
    { screenId: 'other-screen' },
    { nodeId: 'other-node' },
    { draftPath: [...draftPath.slice(0, -2), 'properties', 'variant'] },
    { draftPath: ['workspace', 'currentProject'] },
  ]) {
    expect(await execute(mutation({ draftPath, screenId, ...override }))).toMatchObject({
      ok: false,
    });
  }
  expect(read()).toBe(before);
});

test('offers property and binding controls only under Edit authority', () => {
  const { draftPath, read, screenId } = createHarness();
  const draft = read();
  if (draft === undefined) throw new Error('Expected a seeded draft.');
  const context = createAuthoringDraftContext(draft, draftPath.slice(0, -2));
  const configure = (hasEditAuthority: boolean) =>
    createLiveAuthoringConfiguration(
      manifest,
      projectId,
      revisionId,
      { nodeId, screenId },
      hasEditAuthority,
      context,
    );

  const preview = configure(false);
  // Templates reports the unauthorized media operation as a diagnostic instead of a control.
  expect(preview.authoringInputs).toEqual([
    {
      availability: 'unavailable',
      operation: 'mediaUrlRegister',
      reason: 'The host has not supplied the matching manifest mutation capability and context.',
    },
    {
      availability: 'unavailable',
      operation: 'mediaImport',
      reason: 'The host has not supplied the matching manifest mutation capability and context.',
    },
  ]);
  expect(
    preview.operationActions.filter(({ availability }) => availability === 'available'),
  ).toEqual([]);
  expect(preview.manifestMutationCapabilities).toEqual([]);
  // Preview keeps state-backed values; its only events open a screen, which writes nothing.
  const previewEvents = Object.values(preview.dataBindings).flatMap((binding) =>
    Object.values(binding.events ?? {}).flat(),
  );
  expect(
    new Set(
      previewEvents.map(({ target }) => ('capability' in target ? target.capability : undefined)),
    ),
  ).toEqual(new Set([SCREEN_SELECTION_CAPABILITY]));

  const edit = configure(true);
  expect(Object.values(edit.dataBindings).some(({ events }) => events !== undefined)).toBe(true);
  const available = edit.authoringInputs.filter(({ availability }) => availability === 'available');
  expect(new Set(available.map(({ operation }) => operation))).toEqual(
    new Set([
      'bindingEventAppend',
      'bindingEventMove',
      'bindingEventRemove',
      'bindingPropUpsert',
      'instancePropertyUpdate',
    ]),
  );
});

test('reports a rejected state write with the adapter error and keeps the draft', async () => {
  const { draftPath, execute, read, screenId } = createHarness((adapter) => ({
    ...adapter,
    set: (path, value) =>
      path.includes('children')
        ? { error: { code: 'path_conflict', message: 'Draft write refused.' }, ok: false }
        : adapter.set(path, value),
  }));
  const before = read();

  expect(await execute(mutation({ draftPath, screenId }))).toEqual({
    diagnostics: [{ code: 'path_conflict', message: 'Draft write refused.', severity: 'error' }],
    ok: false,
  });
  expect(read()).toBe(before);
});

test('offers no controls for a draft that state does not hold', () => {
  const { draftPath, read, screenId } = createHarness();
  const stored = read();
  if (stored === undefined) throw new Error('Expected a seeded draft.');
  const statePath = draftPath.slice(0, -2);

  for (const context of [
    createAuthoringDraftContext(undefined, statePath, stored),
    createAuthoringDraftContext(stored, statePath, { ...stored }),
  ]) {
    expect(context).toBeUndefined();
    const { authoringInputs } = createLiveAuthoringConfiguration(
      manifest,
      projectId,
      revisionId,
      { nodeId, screenId },
      true,
      context,
    );
    // Event removal and reordering submit manifest identity only, so they stay available.
    const available = authoringInputs.filter(({ availability }) => availability === 'available');
    expect(new Set(available.map(({ operation }) => operation))).toEqual(
      new Set(['bindingEventRemove', 'bindingEventMove']),
    );
  }
});

/*** Seed the selected node's drafts in a memory state adapter, as the Edit route does. */
function createHarness(decorate = (adapter: StateAdapter) => adapter) {
  const resolution = resolveManifestUiNode(manifest, nodeId);
  if (resolution.status !== 'resolved') throw new Error('Expected the fixture node.');
  const { node, screenId } = resolution.resolved;
  const stateAdapter = decorate(createRuntimeMemoryStateAdapter());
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
  const read = () => {
    const result = stateAdapter.get<AuthoringDraft>(statePath);
    return result.ok ? result.data : undefined;
  };
  return {
    draftPath: [...statePath, 'properties', 'children'],
    execute: (input: ReturnType<typeof mutation>) =>
      execute({ capability: DRAFT_MUTATION_CAPABILITY, input }),
    read,
    screenId,
    stateAdapter,
  };
}

/*** Build one resolved control event as Runtime passes it to the host executor. */
function mutation(overrides: Readonly<Record<string, SerializableValue | undefined>>) {
  return {
    kind: 'set',
    nodeId,
    path: [],
    projectId,
    property: 'children',
    revisionId,
    value: 'Start here',
    ...overrides,
  };
}
