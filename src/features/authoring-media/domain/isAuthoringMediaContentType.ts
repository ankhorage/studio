import type { MediaAssetKind } from '@ankhorage/contracts';

const MEDIA_TYPE = /^([a-z]+)\/[a-z0-9][a-z0-9.+-]*$/;

// The font types outside `font/*` that the published Expo Runtime media picker classifies as fonts.
const APPLICATION_FONT_TYPES: ReadonlySet<string> = new Set([
  'application/font-sfnt',
  'application/font-woff',
  'application/font-woff2',
  'application/vnd.ms-fontobject',
  'application/x-font-opentype',
  'application/x-font-ttf',
]);

/***
 * Accept a bare media type whose family matches the asset kind; a `font` asset may also carry one of
 * the listed application font types, and a `file` asset may carry any family.
 */
export function isAuthoringMediaContentType(kind: MediaAssetKind, contentType: string): boolean {
  const family = MEDIA_TYPE.exec(contentType)?.[1];
  if (family === undefined) return false;
  return (
    kind === 'file' ||
    family === kind ||
    (kind === 'font' && APPLICATION_FONT_TYPES.has(contentType))
  );
}
