import { expect, test } from 'bun:test';

import { type AppManifest, parseAppManifest, type UiNode } from '@ankhorage/contracts';
import { insertManifestUiNode } from '@ankhorage/templates/authoring';

import manifest from '@/ankh.manifest';

import { TREE_MUTATION_CAPABILITIES } from '../constants/authoringMutation';

import { createTargetCapabilityExecutor } from './createTargetCapabilityExecutor';
import { createTemplateManifestMutationExecutor } from './createTemplateManifestMutationExecutor';

const projectId = 'studio-project';
const revisionId = 'revision-1';
const screenId = 'studio-workspace';
const rootId = manifest.screens['studio-workspace'].root.id;
const node = {
  id: 'tree-mutation-text',
  type: 'Text',
  props: { children: 'Inserted' },
} satisfies UiNode;
const insertion = { index: 0, node, parentId: rootId, screenId };

test('inserts, moves and removes through Templates and survives a Save/Reload round trip', async () => {
  const updated: AppManifest[] = [];

  expect(await run(manifest, updated, TREE_MUTATION_CAPABILITIES.nodeInsert, insertion)).toEqual({
    data: null,
    ok: true,
  });
  const inserted = latest(updated);
  expect(childIds(inserted)).toEqual([node.id, ...childIds(manifest)]);

  const lastIndex = childIds(manifest).length;
  const move = { index: lastIndex, nodeId: node.id, parentId: rootId, screenId };
  expect(await run(inserted, updated, TREE_MUTATION_CAPABILITIES.nodeMove, move)).toEqual({
    data: null,
    ok: true,
  });
  expect(childIds(latest(updated))).toEqual([...childIds(manifest), node.id]);

  const reloaded = parseAppManifest(JSON.parse(JSON.stringify(latest(updated))));
  if (!reloaded.ok) throw new Error(reloaded.message);
  const removal = { nodeId: node.id, screenId };
  expect(
    await run(reloaded.manifest, updated, TREE_MUTATION_CAPABILITIES.nodeRemove, removal),
  ).toEqual({
    data: null,
    ok: true,
  });
  expect(childIds(latest(updated))).toEqual(childIds(manifest));
});

test('returns the Templates diagnostics unchanged and leaves the draft unwritten', async () => {
  const updated: AppManifest[] = [];
  const duplicate = { ...insertion, node: { ...node, id: rootId } };
  const owner = insertManifestUiNode(manifest, duplicate);
  if (owner.status !== 'rejected') throw new Error('Expected Templates to reject the identity.');

  expect(await run(manifest, updated, TREE_MUTATION_CAPABILITIES.nodeInsert, duplicate)).toEqual({
    diagnostics: owner.diagnostics.map((entry) => ({ ...entry, severity: 'error' })),
    ok: false,
  });
  expect(
    await run(manifest, updated, TREE_MUTATION_CAPABILITIES.nodeRemove, {
      nodeId: rootId,
      screenId,
    }),
  ).toMatchObject({
    diagnostics: [{ code: 'unsupported-placement', nodeId: rootId }],
    ok: false,
  });
  expect(updated).toEqual([]);
});

test('rejects stale scope and incomplete placement without writing the draft', async () => {
  const updated: AppManifest[] = [];
  const requests = [
    { ...insertion, projectId: 'other-project' },
    { ...insertion, revisionId: 'stale' },
    { ...insertion, index: undefined },
    { ...insertion, parentId: '' },
    { ...insertion, slot: 1 },
    { ...insertion, screenId: null },
    { ...insertion, node: { type: 'Text' } },
  ];

  for (const request of requests) {
    expect(
      await run(manifest, updated, TREE_MUTATION_CAPABILITIES.nodeInsert, request),
    ).toMatchObject({
      diagnostics: [{ code: 'invalid-input' }],
      ok: false,
    });
  }
  expect(updated).toEqual([]);
});

test('has no tree mutation authority without the Edit-only executor', async () => {
  const execute = createTargetCapabilityExecutor({
    apiExecutor: () => Promise.reject(new Error('The API executor must not be reached.')),
    navigation: { navigate: () => undefined },
    navigator: manifest.navigator,
  });

  for (const capability of Object.values(TREE_MUTATION_CAPABILITIES)) {
    expect(await execute({ capability, input: { nodeId: rootId } })).toMatchObject({
      diagnostics: [{ code: 'missing-adapter' }],
      ok: false,
    });
  }
});

/*** Execute one scoped tree operation against a draft, capturing Studio's live-draft write. */
function run(
  draft: AppManifest,
  updated: AppManifest[],
  capability: `${string}.${string}`,
  payload: Readonly<Record<string, unknown>>,
) {
  const execute = createTemplateManifestMutationExecutor({
    manifest: draft,
    onManifestChange: (next) => updated.push(next),
    projectId,
    revisionId,
  });
  return execute({
    capability,
    input: { projectId, revisionId, ...payload },
  });
}

/*** Read the most recent draft write. */
function latest(updated: readonly AppManifest[]) {
  const draft = updated.at(-1);
  if (draft === undefined) throw new Error('Expected an updated manifest.');
  return draft;
}

/*** Read the ordered default children of the workspace screen root. */
function childIds(draft: AppManifest) {
  return (draft.screens['studio-workspace'].root.children ?? []).map(({ id }) => id);
}
