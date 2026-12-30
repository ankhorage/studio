import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import manifest from '@/ankh.manifest';

import { MEDIA_MUTATION_CAPABILITIES } from '../constants/authoringMutation';

import { createTemplateManifestMutationExecutor } from './createTemplateManifestMutationExecutor';

const scope = { projectId: 'project-1', revisionId: 'revision-1' };
const hero = {
  id: 'hero',
  kind: 'image',
  name: 'Hero',
  source: { kind: 'url', url: 'https://example.com/hero.png' },
} as const;
const withHero = { ...manifest, media: { assets: { hero } } } satisfies AppManifest;

test('registers a URL media asset in the project manifest', async () => {
  const { result, updated } = await execute(
    manifest,
    MEDIA_MUTATION_CAPABILITIES.mediaUrlRegister,
    { kind: 'image', name: 'Hero', url: 'https://example.com/hero.png' },
  );

  expect(result).toEqual({ data: null, ok: true });
  expect(Object.values(updated[0]?.media?.assets ?? {})).toMatchObject([
    { kind: 'image', name: 'Hero', source: hero.source },
  ]);
});

test('removes an unreferenced media asset', async () => {
  const { result, updated } = await execute(withHero, MEDIA_MUTATION_CAPABILITIES.mediaRemove, {
    mediaId: 'hero',
  });

  expect(result).toEqual({ data: null, ok: true });
  expect(updated[0]?.media).toBeUndefined();
});

test('assigns a stored image asset to an Image node through Templates', async () => {
  const imageId = 'media-image';
  const target = {
    ...withHero,
    screens: {
      ...withHero.screens,
      'studio-workspace': {
        ...withHero.screens['studio-workspace'],
        root: {
          ...withHero.screens['studio-workspace'].root,
          children: [
            ...(withHero.screens['studio-workspace'].root.children ?? []),
            { id: imageId, type: 'Image', props: { alt: 'Hero' } },
          ],
        },
      },
    },
  } satisfies AppManifest;
  const { result, updated } = await execute(target, 'templates.manifest.instance-property.update', {
    nodeId: imageId,
    property: 'source',
    screenId: 'studio-workspace',
    value: { mediaId: 'hero' },
  });
  expect(result).toEqual({ data: null, ok: true });
  const image = updated[0]?.screens['studio-workspace'].root.children?.find(
    ({ id }) => id === imageId,
  );
  expect(image?.props?.source).toEqual({ mediaId: 'hero' });
});

test('keeps the manifest for a referenced removal or an invalid registration', async () => {
  const referenced = {
    ...withHero,
    screens: {
      ...withHero.screens,
      referencing: {
        id: 'referencing',
        name: 'Referencing',
        root: { id: 'hero-image', type: 'Image', props: { source: { mediaId: 'hero' } } },
      },
    },
  } satisfies AppManifest;

  for (const [target, capability, payload] of [
    [referenced, MEDIA_MUTATION_CAPABILITIES.mediaRemove, { mediaId: 'hero' }],
    [
      manifest,
      MEDIA_MUTATION_CAPABILITIES.mediaUrlRegister,
      { kind: 'image', name: 'Hero', url: 'file:///hero.png' },
    ],
  ] as const) {
    const { result, updated } = await execute(target, capability, payload);
    expect(result).toMatchObject({ ok: false });
    expect(updated).toEqual([]);
  }
});

/*** Run one media operation under the active project revision and capture draft writes. */
async function execute(
  target: AppManifest,
  capability: `${string}.${string}`,
  payload: Readonly<Record<string, unknown>>,
) {
  const updated: AppManifest[] = [];
  const result = await createTemplateManifestMutationExecutor({
    ...scope,
    manifest: target,
    onManifestChange: (next) => updated.push(next),
  })({ capability, input: { ...payload, ...scope } });
  return { result, updated };
}
