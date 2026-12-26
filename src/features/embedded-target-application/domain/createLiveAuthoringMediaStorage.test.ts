import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import manifest from '@/ankh.manifest';

import { createLiveAuthoringConfiguration } from './createLiveAuthoringConfiguration';

const hero = {
  id: 'hero',
  kind: 'image',
  name: 'Hero',
  source: { bucket: 'authoring-media', kind: 'storage', path: 'project-1/object' },
} as const;
const target = { ...manifest, media: { assets: { hero } } } satisfies AppManifest;
const uri = 'http://127.0.0.1:3333/projects/project-1/revisions/revision-1/media/hero';

test('offers import and replacement only with edit authority and an available host', () => {
  expect(listUploadControls(true, true)).toEqual(['ankh-media-import', 'ankh-media-replace-hero']);
  expect(listUploadControls(true, false)).toEqual([]);
  expect(listUploadControls(false, true)).toEqual([]);
});

test('previews stored media with the supplied host URI', () => {
  expect(JSON.stringify(configure(false, false).screens.media)).toContain(uri);
});

/*** Project the live media configuration for one authority and host availability. */
function configure(hasEditAuthority: boolean, canStoreMedia: boolean) {
  return createLiveAuthoringConfiguration(
    target,
    'project-1',
    'revision-1',
    {},
    hasEditAuthority,
    undefined,
    undefined,
    undefined,
    { canStoreMedia, mediaUris: { hero: uri } },
  );
}

/*** Read the device-media controls bound to the Storage upload capability. */
function listUploadControls(hasEditAuthority: boolean, canStoreMedia: boolean) {
  const { dataBindings } = configure(hasEditAuthority, canStoreMedia);
  return Object.entries(dataBindings)
    .filter(([, binding]) => JSON.stringify(binding).includes('"storage.upload"'))
    .map(([id]) => id);
}
