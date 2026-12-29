import { randomUUID } from 'node:crypto';

import { type AppManifest, parseAppManifest } from '@ankhorage/contracts';
import { type Project, type ProjectRepository, projects } from '@ankhorage/projects';
import {
  createMediaAssetId,
  removeMediaAsset,
  upsertMediaAsset,
} from '@ankhorage/templates/authoring';

import { AUTHORING_MEDIA_BUCKET, AUTHORING_MEDIA_MAX_BYTES } from '@/constants/authoringMedia';
import type { AuthoringMediaStorage, AuthoringMediaUpload } from '@/types/authoringMedia';
import type { StudioResponse } from '@/types/studioOperation';
import { thenAsync } from '@/utils/thenAsync';
import { withSessionAsync } from '@/utils/withSessionAsync';

import { isCanonicalProjectId } from '../../studio-project-host/domain/projectResources';
import { readPublishedTemplate } from '../../studio-project-host/domain/readPublishedTemplate';
import type {
  StudioApiRequest,
  StudioProjectAccess,
  StudioProjectSession,
} from '../../studio-project-host/ports/StudioProjectAccess';
import { isAuthoringMediaContentType } from '../domain/isAuthoringMediaContentType';
import { readAuthoringMediaUpload } from '../domain/readAuthoringMediaUpload';
import { readBundledTemplateAssetAsync } from '../domain/readBundledTemplateAssetAsync';
import { readStoredMediaAsset } from '../domain/readStoredMediaAsset';

interface ProjectRevisionTarget {
  readonly projectId: string;
  readonly revisionId: string;
}

interface EditableProject extends ProjectRevisionTarget {
  readonly manifest: AppManifest;
  readonly repository: ProjectRepository;
}

/***
 * Bind authoring media import, removal and retrieval to the Storage port and Projects persistence.
 * Stored bytes are never deleted here: immutable project revisions keep referencing them.
 */
export function createAuthoringMediaOperationHandlers(
  access: StudioProjectAccess,
  storage: AuthoringMediaStorage | undefined,
) {
  return {
    'storage.upload': async (request: StudioApiRequest): Promise<StudioResponse> => {
      if (storage === undefined) return storageUnavailable();
      const upload = readAuthoringMediaUpload(request.body);
      if (upload === undefined) return { status: 400, body: { error: 'invalid_media_upload' } };
      return withEditableProjectAsync(access, request, async (project) =>
        importMediaAsync(storage, project, upload),
      );
    },
    'templates.manifest.media.remove': async (
      request: StudioApiRequest,
    ): Promise<StudioResponse> => {
      if (storage === undefined) return storageUnavailable();
      return withEditableProjectAsync(access, request, async (project) =>
        removeStoredMediaAsync(project, request.params.mediaId),
      );
    },
    'storage.resolve': async (request: StudioApiRequest): Promise<StudioResponse> => {
      if (storage === undefined) return storageUnavailable();
      return withRevisionTargetAsync(access, request, async (session, target) =>
        readMediaContentAsync(storage, session, target, request.params.mediaId),
      );
    },
  };
}

/*** Open the session and canonical project revision named by the request path. */
async function withRevisionTargetAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  next: (session: StudioProjectSession, target: ProjectRevisionTarget) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  const { projectId, revisionId } = request.params;
  if (!projectId || !isCanonicalProjectId(projectId) || !revisionId) return projectNotFound();
  return withSessionAsync(access, request, async (session) =>
    next(session, { projectId, revisionId }),
  );
}

/*** Require Edit authority and a current draft revision before any media side effect. */
async function withEditableProjectAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  next: (project: EditableProject) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  return withRevisionTargetAsync(access, request, async (session, target) => {
    const scope = { kind: 'project', projectId: target.projectId } as const;
    const read = await session.authorizeAsync({ action: 'projects.read', scope });
    if (!read.ok) return read.denial;
    const save = await session.authorizeAsync({ action: 'projects.save', scope });
    if (!save.ok) return save.denial;
    return thenAsync(await read.value.openRepositoryAsync(), async (readRepository) => {
      const project = await projects.read(readRepository, target.projectId);
      if (project === null) return projectNotFound();
      const { draft } = project.manifest;
      if (draft?.revisionId !== target.revisionId) return revisionConflict();
      return thenAsync(await save.value.openRepositoryAsync(), async (repository) =>
        next({ ...target, manifest: draft.manifest, repository }),
      );
    });
  });
}

/*** Store the bytes under a fresh project path, then persist the canonical storage source. */
async function importMediaAsync(
  storage: AuthoringMediaStorage,
  project: EditableProject,
  upload: AuthoringMediaUpload,
): Promise<StudioResponse> {
  const { mediaId } = upload;
  const replaced =
    mediaId === undefined
      ? undefined
      : readStoredMediaAsset(project.manifest, project.projectId, mediaId);
  // A replacement keeps the asset identity and kind so every existing reference stays valid.
  if (mediaId !== undefined && replaced?.kind !== upload.kind) return mediaNotFound();
  const location = { bucket: AUTHORING_MEDIA_BUCKET, path: `${project.projectId}/${randomUUID()}` };
  const stored = await storage.upload({
    ...location,
    body: upload.body,
    contentType: upload.contentType,
    upsert: false,
  });
  if (!stored.ok) return storageFailed();

  const manifest = upsertMediaAsset(project.manifest, {
    id: mediaId ?? createMediaAssetId(upload.name, project.manifest.media?.assets),
    kind: upload.kind,
    name: upload.name,
    contentType: upload.contentType,
    metadata: {
      sizeBytes: upload.body.byteLength,
      ...(upload.fileName === undefined ? {} : { originalFileName: upload.fileName }),
    },
    source: { kind: 'storage', ...location },
  });
  // The object is referenced by no revision until the save succeeds, so a failed save discards it.
  const discardAsync = async () => storage.remove(location);
  const response = await saveManifestAsync(project, manifest).catch(async (error: unknown) => {
    await discardAsync();
    throw error;
  });
  if (response.status !== undefined) await discardAsync();
  return response.status === undefined && mediaId === undefined
    ? { ...response, status: 201 }
    : response;
}

/*** Remove an unreferenced stored asset from the manifest through the Templates rules. */
async function removeStoredMediaAsync(
  project: EditableProject,
  mediaId: string,
): Promise<StudioResponse> {
  if (readStoredMediaAsset(project.manifest, project.projectId, mediaId) === undefined)
    return mediaNotFound();
  const removal = removeMediaAsset(project.manifest, mediaId);
  if (removal.ok) return saveManifestAsync(project, removal.manifest);
  return removal.reason === 'in-use'
    ? { status: 409, body: { error: 'media_in_use', usages: removal.usages } }
    : mediaNotFound();
}

/*** Persist a validated manifest against the revision the request was made for. */
async function saveManifestAsync(
  project: EditableProject,
  manifest: AppManifest,
): Promise<StudioResponse & { readonly body: Project | { readonly error: string } }> {
  if (!parseAppManifest(manifest).ok)
    return { status: 400, body: { error: 'invalid_media_upload' } };
  try {
    const saved = await projects.save(project.repository, {
      expectedRevisionId: project.revisionId,
      id: project.projectId,
      manifest,
    });
    return saved === null ? projectNotFound() : { body: saved };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Project manifest revision conflict:'))
      return revisionConflict();
    throw error;
  }
}

/*** Serve only the bytes a revision of this project declares, as inert content. */
async function readMediaContentAsync(
  storage: AuthoringMediaStorage | undefined,
  session: StudioProjectSession,
  { projectId, revisionId }: ProjectRevisionTarget,
  mediaId: string,
): Promise<StudioResponse> {
  const allowed = await session.authorizeAsync({
    action: 'projects.revision',
    scope: { kind: 'project', projectId },
  });
  if (!allowed.ok) return allowed.denial;
  return thenAsync(await allowed.value.openRepositoryAsync(), async (repository) => {
    const [revision, project] = await Promise.all([
      projects.revision(repository, { id: projectId, revisionId }),
      projects.read(repository, projectId),
    ]);
    if (revision === null) return projectNotFound();
    const asset = readStoredMediaAsset(revision.manifest, projectId, mediaId);
    if (asset === undefined) {
      const template = readPublishedTemplate(project?.template);
      const bundled =
        template === undefined
          ? undefined
          : await readBundledTemplateAssetAsync(template, revision.manifest, mediaId);
      return bundled === undefined ? mediaNotFound() : mediaContent(bundled);
    }
    if (storage === undefined) return storageUnavailable();
    const { bucket, path } = asset.source;
    const read = await storage.read({ bucket, path, maxBytes: AUTHORING_MEDIA_MAX_BYTES });
    if (!read.ok) return read.error.code === 'not_found' ? mediaNotFound() : storageFailed();
    const { contentType } = asset;
    return mediaContent({
      body: Buffer.from(read.data.body),
      contentType:
        contentType !== undefined && isAuthoringMediaContentType(asset.kind, contentType)
          ? contentType
          : 'application/octet-stream',
    });
  });
}

/*** Deliver verified media bytes with the same private response policy for either source. */
function mediaContent({
  body,
  contentType,
}: {
  readonly body: Buffer;
  readonly contentType: string;
}): StudioResponse {
  return {
    body,
    headers: {
      'cache-control': 'private, no-store',
      'content-security-policy': "default-src 'none'; sandbox",
      'content-type': contentType,
      'x-content-type-options': 'nosniff',
    },
  };
}

/*** Return the stable not-found response for a missing project or revision identity. */
function projectNotFound() {
  return { status: 404, body: { error: 'project_not_found' } };
}

/*** Return the stable not-found response for media this project does not store. */
function mediaNotFound() {
  return { status: 404, body: { error: 'media_not_found' } };
}

/*** Return the stable conflict response for a stale project revision. */
function revisionConflict() {
  return { status: 409, body: { error: 'project_conflict' } };
}

/*** Refuse media operations where the composition supplies no storage provider. */
function storageUnavailable() {
  return { status: 503, body: { error: 'media_storage_unavailable' } };
}

/*** Report a provider failure without exposing provider detail. */
function storageFailed() {
  return { status: 503, body: { error: 'media_storage_failed' } };
}
