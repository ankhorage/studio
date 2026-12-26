import type { MediaAssetKind } from '@ankhorage/contracts';
import { EXPO_MEDIA_PICKER_FONT_CONTENT_TYPES } from '@ankhorage/expo-runtime/media-picker';

const MEDIA_TYPE = /^([a-z]+)\/[a-z0-9][a-z0-9.+-]*$/;

/***
 * Accept a bare media type whose family matches the asset kind; a `font` asset may also carry one of
 * the application font types of the published Expo Runtime media picker, and a `file` asset may
 * carry any family.
 */
export function isAuthoringMediaContentType(kind: MediaAssetKind, contentType: string): boolean {
  const family = MEDIA_TYPE.exec(contentType)?.[1];
  if (family === undefined) return false;
  return (
    kind === 'file' ||
    family === kind ||
    (kind === 'font' && EXPO_MEDIA_PICKER_FONT_CONTENT_TYPES.includes(contentType))
  );
}
