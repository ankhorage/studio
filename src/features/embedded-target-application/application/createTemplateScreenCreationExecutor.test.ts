import { expect, test } from 'bun:test';

import { type AppManifest, parseAppManifest } from '@ankhorage/contracts';

import manifest from '@/ankh.manifest';

import { SCREEN_CREATION_CAPABILITY } from '../constants/screenMutation';

import { createTargetCapabilityExecutor } from './createTargetCapabilityExecutor';
import { createTemplateManifestMutationExecutor } from './createTemplateManifestMutationExecutor';

const projectId = 'studio-project';
const revisionId = 'revision-1';
const existingId = 'studio-workspace';
const creation = { id: 'created-screen', name: 'Created screen', rootNodeId: 'created-root' };

test('creates a blank screen, preserves the manifest and survives a Save/Reload round trip', async () => {
  const { result, written } = await run(creation);

  expect(result).toEqual({ data: null, ok: true });
  expect(written).toHaveLength(1);
  const reloaded = parseAppManifest(JSON.parse(JSON.stringify(written.at(0))));
  if (!reloaded.ok) throw new Error(reloaded.message);
  const screens = new Map(Object.entries(reloaded.manifest.screens));
  expect(screens.get(creation.id)).toMatchObject({
    id: creation.id,
    name: creation.name,
    root: { id: creation.rootNodeId, type: 'Screen' },
  });
  screens.delete(creation.id);
  expect(Object.fromEntries(screens)).toEqual(manifest.screens);
  expect(reloaded.manifest.navigator).toEqual(manifest.navigator);
});

test('returns the Templates rejection reason and leaves the draft unwritten', async () => {
  const cases = [
    [{ ...creation, id: existingId }, 'existing-screen-id'],
    [{ ...creation, rootNodeId: manifest.screens['studio-workspace'].root.id }, 'existing-node-id'],
    [{ ...creation, id: '' }, 'invalid-screen-id'],
    [{ ...creation, name: '  ' }, 'invalid-screen-name'],
    [{ ...creation, rootNodeId: '' }, 'invalid-node-id'],
  ] as const;

  for (const [input, reason] of cases) {
    const { result, written } = await run(input);
    expect(result).toEqual({
      diagnostics: [
        {
          code: 'invalid-input',
          message: `Screen creation rejected: ${reason}.`,
          severity: 'error',
        },
      ],
      ok: false,
    });
    expect(written).toHaveLength(0);
  }
});

test('rejects malformed, stale or foreign-project requests without writing', async () => {
  const cases = [
    { ...creation, id: undefined },
    { ...creation, name: 1 },
    { ...creation, rootNodeId: null },
    { ...creation, projectId: 'other-project' },
    { ...creation, revisionId: 'stale' },
  ];

  for (const input of cases) {
    const { result, written } = await run(input);
    expect(result.ok).toBe(false);
    expect(written).toHaveLength(0);
  }
});

test('is unavailable without Edit authority', async () => {
  const execute = createTargetCapabilityExecutor({
    apiExecutor: () => Promise.resolve({ data: null, ok: true }),
    navigation: { navigate: () => undefined },
    navigator: manifest.navigator,
  });

  expect(
    await execute({
      capability: SCREEN_CREATION_CAPABILITY,
      input: { projectId, revisionId, ...creation },
    }),
  ).toMatchObject({ diagnostics: [{ code: 'missing-adapter' }], ok: false });
});

/*** Run one creation request against the checked-in manifest and collect every written draft. */
async function run(overrides: Readonly<Record<string, unknown>>) {
  const written: AppManifest[] = [];
  const execute = createTemplateManifestMutationExecutor({
    manifest,
    onManifestChange: (next) => written.push(next),
    projectId,
    revisionId,
  });
  const result = await execute({
    capability: SCREEN_CREATION_CAPABILITY,
    input: { projectId, revisionId, ...overrides },
  });
  return { result, written };
}
