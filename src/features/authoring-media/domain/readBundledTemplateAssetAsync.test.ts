import { expect, test } from 'bun:test';

import { createTemplateArtifact } from '@ankhorage/templates';

import { readBundledTemplateAssetAsync } from './readBundledTemplateAssetAsync';

const template = { category: 'books_reading', slug: 'reader' } as const;

test('reads only bundled media declared by the published template and manifest', async () => {
  const { manifest } = createTemplateArtifact(template);
  const declared = manifest.media?.assets['the-jungle-book-cover'];
  expect(declared).toBeDefined();
  if (declared === undefined) return;
  const cover = await readBundledTemplateAssetAsync(template, manifest, 'the-jungle-book-cover');
  expect(cover?.contentType).toBe('image/png');
  expect(cover?.body.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(await readBundledTemplateAssetAsync(template, manifest, 'missing')).toBeUndefined();
  expect(
    await readBundledTemplateAssetAsync(
      template,
      {
        ...manifest,
        media: {
          assets: {
            ...manifest.media?.assets,
            'the-jungle-book-cover': {
              ...declared,
              source: { kind: 'bundled', path: 'assets/images/other.png' },
            },
          },
        },
      },
      'the-jungle-book-cover',
    ),
  ).toBeUndefined();
});
