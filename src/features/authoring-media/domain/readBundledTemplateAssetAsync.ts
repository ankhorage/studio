import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { AppManifest } from '@ankhorage/contracts';
import { createTemplateArtifact } from '@ankhorage/templates';

import type { PublishedTemplate } from '../../studio-project-host/domain/readPublishedTemplate';

/*** Read only a published template file declared by the selected manifest asset. */
export async function readBundledTemplateAssetAsync(
  template: PublishedTemplate,
  manifest: AppManifest,
  mediaId: string,
): Promise<undefined | { readonly body: Buffer; readonly contentType: string }> {
  const asset = Object.entries(manifest.media?.assets ?? {}).find(([id]) => id === mediaId)?.[1];
  if (asset?.kind !== 'image' || asset.source.kind !== 'bundled') return undefined;
  const assetPath = asset.source.path;
  const artifact = createTemplateArtifact(template);
  const published = artifact.assets.find(
    (entry) => entry.mediaId === mediaId && entry.targetPath === assetPath,
  );
  if (published === undefined) return undefined;
  const packageRoot = resolve(
    dirname(fileURLToPath(import.meta.resolve('@ankhorage/templates'))),
    '..',
  );
  const filePath = resolve(packageRoot, published.sourcePath);
  if (!filePath.startsWith(`${packageRoot}/`)) return undefined;
  try {
    return {
      body: await readFile(filePath),
      contentType: published.contentType ?? 'application/octet-stream',
    };
  } catch {
    return undefined;
  }
}
