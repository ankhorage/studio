import { MEDIA_ASSET_KINDS } from '@ankhorage/contracts';

import { AUTHORING_MEDIA_MAX_BYTES } from '@/constants/authoringMedia';
import type { AuthoringMediaUpload } from '@/types/authoringMedia';

import { isAuthoringMediaContentType } from './isAuthoringMediaContentType';

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/*** Decode an untrusted import request, or refuse it before any storage or persistence effect. */
export function readAuthoringMediaUpload(value: unknown): AuthoringMediaUpload | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const candidate = value as Readonly<Record<string, unknown>>;
  const kind = MEDIA_ASSET_KINDS.find((entry) => entry === candidate.kind);
  const name = readText(candidate.name);
  const { contentType, data, fileName, mediaId } = candidate;
  if (kind === undefined || name === undefined || typeof contentType !== 'string') return undefined;
  if (!isAuthoringMediaContentType(kind, contentType)) return undefined;
  if (mediaId !== undefined && readText(mediaId) === undefined) return undefined;
  const body = decodeBody(data);
  if (body === undefined) return undefined;
  return {
    body,
    contentType,
    kind,
    name,
    ...(typeof fileName === 'string' && fileName.length > 0 ? { fileName } : {}),
    ...(typeof mediaId === 'string' ? { mediaId } : {}),
  };
}

/*** Read one trimmed, non-empty string. */
function readText(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

/*** Decode strict, non-empty Base64 within the object size limit. */
function decodeBody(value: unknown): Uint8Array | undefined {
  if (typeof value !== 'string' || value.length % 4 !== 0 || !BASE64.test(value)) return undefined;
  const body = Buffer.from(value, 'base64');
  return body.byteLength <= AUTHORING_MEDIA_MAX_BYTES ? body : undefined;
}
