import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import manifest from '@/ankh.manifest';

import { createAuthoringMediaAssetResolver } from './createAuthoringMediaAssetResolver';
import { createAuthoringMediaUris } from './createAuthoringMediaUris';

const saved = {
  ...manifest,
  media: {
    assets: {
      hero: {
        id: 'hero',
        kind: 'image',
        name: 'Hero',
        source: { bucket: 'authoring-media', kind: 'storage', path: 'project/object' },
      },
      link: {
        id: 'link',
        kind: 'image',
        name: 'Link',
        source: { kind: 'url', url: 'https://example.com/a.png' },
      },
    },
  },
} satisfies AppManifest;

test('maps only stored media to the trusted-host route of the saved revision', () => {
  const resolve = createAuthoringMediaAssetResolver({
    hostUrl: 'http://127.0.0.1:3333',
    projectId: 'project',
    revisionId: 'revision',
  });

  expect(createAuthoringMediaUris(saved, resolve)).toEqual({
    hero: 'http://127.0.0.1:3333/projects/project/revisions/revision/media/hero',
  });
  expect(createAuthoringMediaUris(saved, undefined)).toEqual({});
});
