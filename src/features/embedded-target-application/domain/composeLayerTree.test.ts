import { expect, test } from 'bun:test';

import { type AppManifest, parseAppManifest } from '@ankhorage/contracts';
import { createAnkhLayerTree } from '@ankhorage/templates/authoring';

import manifest from '@/ankh.manifest';
import { readBindingInvocation } from '@/utils/readBindingInvocation';

import { createTemplateManifestMutationExecutor } from '../application/createTemplateManifestMutationExecutor';
import {
  LAYER_TREE_CAPABILITIES,
  TREE_MUTATION_CAPABILITIES,
} from '../constants/authoringMutation';

import { composeLayerTree } from './composeLayerTree';
import { createLiveAuthoringConfiguration } from './createLiveAuthoringConfiguration';

const screenId = 'studio-workspace';
const projectId = 'project';
const revisionId = 'revision';
const input = {
  projectId: { kind: 'literal' as const, value: projectId },
  revisionId: { kind: 'literal' as const, value: revisionId },
};
const firstChild = manifest.screens['studio-workspace'].root.children?.[0]?.id ?? '';

test('appends the published layer tree to the screen-detail screen only', () => {
  const configuration = createLiveAuthoringConfiguration(manifest, projectId, revisionId, {
    screenId,
  });
  const layerTree = createLayerTree(manifest);
  const composed = composeLayerTree(configuration, layerTree);
  const children = composed.screens['screen-detail']?.children ?? [];

  expect(children.slice(0, -1)).toEqual(configuration.screens['screen-detail']?.children ?? []);
  expect(children.at(-1)).toBe(layerTree.node);
  expect(composed.dataBindings).toMatchObject(layerTree.bindings);
  expect({ ...composed.screens, 'screen-detail': undefined }).toEqual({
    ...configuration.screens,
    'screen-detail': undefined,
  });
});

test('leaves a configuration without a selected screen unchanged', () => {
  const configuration = createLiveAuthoringConfiguration(manifest, projectId, revisionId);

  expect(composeLayerTree(configuration, createLayerTree(manifest))).toBe(configuration);
});

test('submits the published removal through the Templates executor and survives Reload', async () => {
  const updated: AppManifest[] = [];
  const binding = createLayerTree(manifest).bindings['ankh-layer-tree-remove'];
  const target = binding.events?.press[0]?.target;
  if (target === undefined) throw new Error('Expected an offered removal.');
  const execute = createTemplateManifestMutationExecutor({
    manifest,
    onManifestChange: (next) => updated.push(next),
    projectId,
    revisionId,
  });

  expect(readBindingInvocation(target)?.capability).toBe(TREE_MUTATION_CAPABILITIES.nodeRemove);
  expect(
    await execute({
      capability: TREE_MUTATION_CAPABILITIES.nodeRemove,
      input: { nodeId: firstChild, projectId, revisionId, screenId },
    }),
  ).toEqual({ data: null, ok: true });
  const reloaded = parseAppManifest(JSON.parse(JSON.stringify(updated.at(-1))));
  if (!reloaded.ok) throw new Error(reloaded.message);
  const childIds = reloaded.manifest.screens['studio-workspace'].root.children?.map(({ id }) => id);
  expect(childIds).not.toContain(firstChild);
});

/*** Compose the published tree with the first child of the workspace screen selected. */
function createLayerTree(draft: AppManifest) {
  return createAnkhLayerTree({
    expandedIds: [],
    expansion: { capability: LAYER_TREE_CAPABILITIES.expansion, input },
    manifest: draft,
    remove: { capability: TREE_MUTATION_CAPABILITIES.nodeRemove, input },
    screenId,
    selectedIds: [firstChild],
    selection: { capability: LAYER_TREE_CAPABILITIES.selection, input },
  });
}
