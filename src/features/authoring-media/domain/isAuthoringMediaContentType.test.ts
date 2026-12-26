import { expect, test } from 'bun:test';

import { MEDIA_ASSET_KINDS } from '@ankhorage/contracts';

import { isAuthoringMediaContentType } from './isAuthoringMediaContentType';

const applicationFontTypes = [
  'application/font-sfnt',
  'application/font-woff',
  'application/font-woff2',
  'application/vnd.ms-fontobject',
  'application/x-font-opentype',
  'application/x-font-ttf',
];

test('accepts the picker font types for font and generic file assets only', () => {
  for (const contentType of applicationFontTypes)
    expect(
      MEDIA_ASSET_KINDS.filter((kind) => isAuthoringMediaContentType(kind, contentType)),
    ).toEqual(['font', 'file']);
});

test('never treats another binary media type as a font', () => {
  for (const contentType of [
    'application/octet-stream',
    'application/pdf',
    'application/font',
    'application/x-font-woff',
    'application/font-woff2+zip',
    'application/font-woff; charset=binary',
    'APPLICATION/FONT-WOFF',
  ])
    expect(isAuthoringMediaContentType('font', contentType)).toBe(false);
});
