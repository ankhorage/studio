import type { RuntimeMediaAssetResolver } from '@ankhorage/runtime';

import { AUTHORING_MEDIA_BUCKET } from '@/constants/authoringMedia';

/*** Resolve stored authoring media of one project revision to its trusted-host retrieval URL. */
export function createAuthoringMediaAssetResolver({
  hostUrl,
  projectId,
  revisionId,
  bundledMediaUris,
}: {
  readonly hostUrl: string | undefined;
  readonly projectId: string | undefined;
  readonly revisionId: string | undefined;
  readonly bundledMediaUris?: Readonly<Record<string, string>>;
}): RuntimeMediaAssetResolver | undefined {
  if (!hostUrl && bundledMediaUris === undefined) return undefined;
  const root = hostUrl?.replace(/\/+$/, '');
  const projectBase =
    root === undefined || projectId === undefined || revisionId === undefined
      ? undefined
      : `${root}/projects/${encodeURIComponent(projectId)}/revisions/${encodeURIComponent(revisionId)}/media`;
  if (projectBase === undefined && bundledMediaUris === undefined) return undefined;
  return ({ asset }) => {
    if (asset.source.kind === 'storage' && asset.source.bucket === AUTHORING_MEDIA_BUCKET)
      return projectBase === undefined ? null : `${projectBase}/${encodeURIComponent(asset.id)}`;
    if (asset.source.kind === 'bundled')
      return projectBase === undefined
        ? (bundledMediaUris?.[asset.id] ?? null)
        : `${projectBase}/${encodeURIComponent(asset.id)}`;
    return null;
  };
}
