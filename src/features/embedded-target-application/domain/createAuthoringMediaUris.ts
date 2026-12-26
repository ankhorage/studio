import type { AppManifest } from '@ankhorage/contracts';
import type { RuntimeMediaAssetResolver } from '@ankhorage/runtime';

/***
 * Collect the trusted-host URIs of the stored media one saved project revision declares. Assets the
 * resolver does not serve get no URI.
 */
export function createAuthoringMediaUris(
  savedManifest: AppManifest,
  resolveMediaAsset: RuntimeMediaAssetResolver | undefined,
): Readonly<Record<string, string>> {
  return Object.fromEntries(
    Object.values(savedManifest.media?.assets ?? {}).flatMap((asset) => {
      const uri = resolveMediaAsset?.({ asset });
      return typeof uri === 'string' ? [[asset.id, uri] as const] : [];
    }),
  );
}
