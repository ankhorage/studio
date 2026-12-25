import type { MediaAssetKind } from '@ankhorage/contracts';

const MEDIA_TYPE = /^([a-z]+)\/[a-z0-9][a-z0-9.+-]*$/;

/*** Accept a bare media type whose family matches the asset kind; a `file` asset may carry any family. */
export function isAuthoringMediaContentType(kind: MediaAssetKind, contentType: string): boolean {
  const family = MEDIA_TYPE.exec(contentType)?.[1];
  return family !== undefined && (kind === 'file' || family === kind);
}
