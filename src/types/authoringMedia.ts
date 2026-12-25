import type { MediaAssetKind } from '@ankhorage/contracts';
import type { StorageReadAdapter } from '@ankhorage/contracts/storage-read';
import type { StoragePort } from '@ankhorage/storage';

/** The published storage capabilities the trusted host composes for authoring media. */
export type AuthoringMediaStorage = StorageReadAdapter & StoragePort;

/** One validated device-media import, or the replacement of an existing stored asset. */
export interface AuthoringMediaUpload {
  readonly body: Uint8Array;
  readonly contentType: string;
  readonly kind: MediaAssetKind;
  readonly name: string;
  readonly fileName?: string;
  readonly mediaId?: string;
}
