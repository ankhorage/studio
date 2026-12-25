import type { RuntimeMediaAssetResolver } from '@ankhorage/runtime';

import { AUTHORING_MEDIA_BUCKET } from '@/constants/authoringMedia';

/*** Resolve stored authoring media of one project revision to its trusted-host retrieval URL. */
export function createAuthoringMediaAssetResolver({
  hostUrl,
  projectId,
  revisionId,
}: {
  readonly hostUrl: string | undefined;
  readonly projectId: string | undefined;
  readonly revisionId: string | undefined;
}): RuntimeMediaAssetResolver | undefined {
  if (!hostUrl || projectId === undefined || revisionId === undefined) return undefined;
  const base = `${hostUrl.replace(/\/+$/, '')}/projects/${encodeURIComponent(projectId)}/revisions/${encodeURIComponent(revisionId)}/media`;
  return ({ asset }) =>
    asset.source.kind === 'storage' && asset.source.bucket === AUTHORING_MEDIA_BUCKET
      ? `${base}/${encodeURIComponent(asset.id)}`
      : null;
}
