import type { AppManifest, MediaAsset, MediaStorageSource } from '@ankhorage/contracts';

import { AUTHORING_MEDIA_BUCKET } from '@/constants/authoringMedia';

/***
 * Read one manifest asset stored in this project's own authoring media. A manifest is client-writable,
 * so a source naming another bucket, storage connection or project is never followed.
 */
export function readStoredMediaAsset(
  manifest: AppManifest,
  projectId: string,
  mediaId: string,
): (MediaAsset & { readonly source: MediaStorageSource }) | undefined {
  const asset = Object.entries(manifest.media?.assets ?? {}).find(([id]) => id === mediaId)?.[1];
  if (asset?.source.kind !== 'storage') return undefined;
  const { bucket, path, storageId } = asset.source;
  return bucket === AUTHORING_MEDIA_BUCKET &&
    storageId === undefined &&
    path.startsWith(`${projectId}/`)
    ? { ...asset, source: asset.source }
    : undefined;
}
