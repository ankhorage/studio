import { expect, test } from 'bun:test';

import { type AppManifest, parseAppManifest } from '@ankhorage/contracts';

import manifest from '@/ankh.manifest';
import { readBindingInvocation } from '@/utils/readBindingInvocation';

import { SCREEN_MUTATION_CAPABILITIES } from '../constants/screenMutation';
import { createLiveAuthoringConfiguration } from '../domain/createLiveAuthoringConfiguration';

import { createTemplateManifestMutationExecutor } from './createTemplateManifestMutationExecutor';

const projectId = 'studio-project';
const revisionId = 'revision-1';
const screenId = 'studio-workspace';
const { screenMetadata, screenRequirements } = SCREEN_MUTATION_CAPABILITIES;
const screen = manifest.screens['studio-workspace'];

test('writes screen metadata without changing identity, UI tree or unrelated fields', async () => {
  const updated = await apply(manifest, screenMetadata, {
    kind: 'set',
    path: ['title'],
    pathPrefix: [],
    value: 'Workspace title',
  });

  expect(findScreen(updated)).toEqual({ ...screen, title: 'Workspace title' });
  expect(updated).toEqual({
    ...manifest,
    screens: { ...manifest.screens, 'studio-workspace': { ...screen, title: 'Workspace title' } },
  });
});

test('declares and removes a screen requirement and keeps it through a saved reload', async () => {
  const declared = await apply(manifest, screenRequirements, {
    kind: 'set',
    path: ['permissions', 'camera'],
    pathPrefix: ['requires'],
    value: true,
  });
  if (declared === undefined) throw new Error('Expected a declared requirement.');
  const reloaded = parseAppManifest(JSON.parse(JSON.stringify(declared)));
  if (!reloaded.ok) throw new Error(reloaded.message);
  expect(findScreen(reloaded.manifest)?.requires).toEqual({ permissions: { camera: true } });
  expect(findScreen(declared)?.root).toEqual(screen.root);
  expect(declared.infra).toEqual(manifest.infra);

  const removed = await apply(declared, screenRequirements, {
    kind: 'unset',
    path: ['permissions', 'camera'],
    pathPrefix: ['requires'],
  });
  expect(findScreen(removed)).toEqual(screen);
});

test('rejects requests outside the loaded draft, screen or capability projection', async () => {
  const title = { kind: 'set', path: ['title'], pathPrefix: [], value: 'Renamed' };
  const camera = {
    kind: 'set',
    path: ['permissions', 'camera'],
    pathPrefix: ['requires'],
    value: true,
  };
  const cases = [
    [screenMetadata, { ...title, projectId: 'other-project' }],
    [screenMetadata, { ...title, revisionId: 'stale' }],
    [screenMetadata, { ...title, screenId: 'missing-screen' }],
    [screenMetadata, { ...title, screenId: '' }],
    [screenMetadata, { ...title, pathPrefix: null }],
    [screenMetadata, { ...title, kind: 'replace' }],
    [screenMetadata, { ...title, path: 'title' }],
    [screenMetadata, { ...title, path: ['id'] }],
    [screenMetadata, { ...title, path: ['root'] }],
    [screenMetadata, camera],
    [screenMetadata, { ...camera, pathPrefix: [], path: ['requires', 'permissions', 'camera'] }],
    [screenRequirements, title],
    [screenRequirements, { ...camera, pathPrefix: ['requires', 'permissions'], path: ['camera'] }],
    [screenRequirements, { ...camera, path: [] }],
  ] as const;

  for (const [capability, overrides] of cases)
    expect(await apply(manifest, capability, overrides)).toBeUndefined();
});

test('accepts the request identity and path prefix that the Edit configuration emits', async () => {
  const { dataBindings } = createLiveAuthoringConfiguration(
    manifest,
    projectId,
    revisionId,
    { screenId },
    true,
  );
  const emitted = Object.values(dataBindings)
    .flatMap((binding) => Object.values(binding.events ?? {}).flat())
    .map(({ target }) => readBindingInvocation(target))
    .find((invocation) => invocation?.capability === screenMetadata)?.input;
  const literals = Object.fromEntries(
    Object.entries(emitted ?? {}).flatMap(([key, expression]) =>
      'kind' in expression && expression.kind === 'literal' ? [[key, expression.value]] : [],
    ),
  );

  const updated = await apply(manifest, screenMetadata, {
    ...literals,
    kind: 'set',
    path: ['name'],
    value: 'Renamed',
  });
  expect(findScreen(updated)?.name).toBe('Renamed');
});

/*** Read the screen under test from a written draft. */
function findScreen(draft: AppManifest | undefined) {
  return Object.values(draft?.screens ?? {}).find(({ id }) => id === screenId);
}

/*** Run one screen-detail request and return the written draft, or undefined when nothing was written. */
async function apply(
  draft: AppManifest,
  capability: `${string}.${string}`,
  overrides: Readonly<Record<string, unknown>>,
) {
  const written: AppManifest[] = [];
  const execute = createTemplateManifestMutationExecutor({
    manifest: draft,
    onManifestChange: (next) => written.push(next),
    projectId,
    revisionId,
  });
  const result = await execute({
    capability,
    input: { projectId, revisionId, screenId, ...overrides },
  });
  expect(result.ok).toBe(written.length === 1);
  return written.at(0);
}
