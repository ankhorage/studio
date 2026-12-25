import { expect, test } from 'bun:test';

import type { MediaAsset } from '@ankhorage/contracts';

import { createAuthoringMediaAssetResolver } from './createAuthoringMediaAssetResolver';

const scope = { hostUrl: 'http://127.0.0.1:3333/', projectId: 'project', revisionId: 'r 1' };
const asset: MediaAsset = {
  id: 'hero',
  kind: 'image',
  name: 'Hero',
  source: { bucket: 'authoring-media', kind: 'storage', path: 'project/object' },
};

test('resolves stored media to the project revision route of the trusted host', () => {
  const resolve = createAuthoringMediaAssetResolver(scope);

  expect(resolve?.({ asset })).toBe(
    'http://127.0.0.1:3333/projects/project/revisions/r%201/media/hero',
  );
  expect(
    resolve?.({ asset: { ...asset, source: { kind: 'bundled', path: 'assets/a.png' } } }),
  ).toBeNull();
});

test('offers no resolver without a host or a saved project revision', () => {
  expect(createAuthoringMediaAssetResolver({ ...scope, hostUrl: undefined })).toBeUndefined();
  expect(createAuthoringMediaAssetResolver({ ...scope, revisionId: undefined })).toBeUndefined();
});
