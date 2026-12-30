import { expect, test } from 'bun:test';

import type { AppManifest, MediaAsset } from '@ankhorage/contracts';
import { type Project, type ProjectRepository, projects } from '@ankhorage/projects';
import { createTemplateArtifact } from '@ankhorage/templates';

import manifest from '@/ankh.manifest';
import type { AuthoringMediaStorage } from '@/types/authoringMedia';

import type {
  StudioProjectAccess,
  StudioProjectAction,
} from '../../studio-project-host/ports/StudioProjectAccess';

import { createAuthoringMediaOperationHandlers } from './createAuthoringMediaOperationHandlers';

const projectId = 'media-project';
const png = { contentType: 'image/png', data: 'aGVybw==', kind: 'image', name: 'Hero' };

test('imports device media as a canonical storage source and serves it for that revision', async () => {
  const host = await createHostAsync();

  const imported = await host.uploadAsync(png);
  expect(imported.status).toBe(201);
  const asset = await host.readAssetAsync('hero');
  expect(asset).toMatchObject({
    contentType: 'image/png',
    metadata: { sizeBytes: 4 },
    source: { bucket: 'authoring-media', kind: 'storage' },
  });
  expect(asset?.source.kind === 'storage' && asset.source.path).toStartWith(`${projectId}/`);

  const served = await host.resolveAsync('hero');
  expect(served.headers).toMatchObject({
    'content-type': 'image/png',
    'x-content-type-options': 'nosniff',
  });
  expect(String(served.body)).toBe('hero');
});

test('replaces stored media under the same identity and keeps earlier revisions retrievable', async () => {
  const host = await createHostAsync();
  await host.uploadAsync(png);
  const first = await host.revisionIdAsync();

  const replaced = await host.uploadAsync({ ...png, data: 'bmV4dA==', mediaId: 'hero' });

  expect(replaced.status).toBeUndefined();
  expect(String((await host.resolveAsync('hero')).body)).toBe('next');
  expect(String((await host.resolveAsync('hero', first)).body)).toBe('hero');
});

test('imports and replaces an application font type under the same identity', async () => {
  const host = await createHostAsync();
  const font = { contentType: 'application/x-font-ttf', data: 'aGVybw==', kind: 'font' };

  expect((await host.uploadAsync({ ...font, name: 'Brand' })).status).toBe(201);
  const replaced = await host.uploadAsync({
    ...font,
    contentType: 'application/font-woff2',
    data: 'bmV4dA==',
    mediaId: 'brand',
    name: 'Brand',
  });

  expect(replaced.status).toBeUndefined();
  expect(await host.readAssetAsync('brand')).toMatchObject({
    contentType: 'application/font-woff2',
    kind: 'font',
  });
  expect((await host.resolveAsync('brand')).headers).toMatchObject({
    'content-type': 'application/font-woff2',
  });
});

test('removes only unreferenced stored media and never deletes revision bytes', async () => {
  const host = await createHostAsync();
  await host.uploadAsync(png);
  await host.referenceAsync('hero');

  expect((await host.removeAsync('hero')).status).toBe(409);
  await host.saveAsync(await host.withoutScreenAsync());
  expect((await host.removeAsync('hero')).status).toBeUndefined();
  expect(await host.readAssetAsync('hero')).toBeUndefined();
  expect(host.objects.size).toBe(1);
});

test('refuses stale revisions, missing Edit authority and invalid uploads before any effect', async () => {
  const host = await createHostAsync();

  expect((await host.uploadAsync(png, 'stale')).status).toBe(409);
  expect((await host.uploadAsync({ ...png, contentType: 'text/html' })).status).toBe(400);
  expect((await host.uploadAsync({ ...png, data: 'not base64' })).status).toBe(400);
  expect((await host.uploadAsync({ ...png, mediaId: 'absent' })).status).toBe(404);
  host.denied.add('projects.save');
  expect((await host.uploadAsync(png)).status).toBe(403);
  expect(host.objects.size).toBe(0);
});

test('discards the stored object when the project save fails', async () => {
  const host = await createHostAsync();
  host.failSaves();

  const failure = await host.uploadAsync(png).catch((error: unknown) => error);

  expect(failure).toMatchObject({ message: 'save failed' });
  expect(host.objects.size).toBe(0);
});

test('never follows a manifest source that leaves the project media', async () => {
  const host = await createHostAsync();
  await host.uploadAsync(png);
  const current = await host.manifestAsync();
  await host.saveAsync({
    ...current,
    media: {
      assets: {
        foreign: {
          id: 'foreign',
          kind: 'image',
          name: 'Foreign',
          source: { bucket: 'authoring-media', kind: 'storage', path: 'other-project/object' },
        },
      },
    },
  });

  expect((await host.resolveAsync('foreign')).status).toBe(404);
});

test('serves only declared bundled media from a project’s verified template', async () => {
  const host = await createHostAsync({ category: 'books_reading', slug: 'reader' });
  const served = await host.resolveAsync('the-jungle-book-cover');

  expect(served.headers?.['content-type']).toBe('image/png');
  expect((served.body as Buffer).subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect((await host.resolveAsync('absent')).status).toBe(404);
});

test('reports media storage as unavailable where no provider is composed', async () => {
  const handlers = createAuthoringMediaOperationHandlers(createAccess(new Set()), undefined);

  const response = await handlers['storage.resolve']({ headers: {}, params: {} });

  expect(response.status).toBe(503);
});

/*** Compose the media operations over an in-memory Projects repository and Storage port. */
async function createHostAsync(template?: {
  readonly category: 'books_reading';
  readonly slug: 'reader';
}) {
  const records = new Map<string, Project>();
  const state = { failing: false };
  const repository: ProjectRepository = {
    createAsync: (project) => Promise.resolve(void records.set(project.id, project)),
    deleteAsync: () => Promise.resolve(null),
    listAsync: () => Promise.resolve([...records.values()]),
    readAsync: (id) => Promise.resolve(records.get(id) ?? null),
    updateAsync: (id, update) => {
      if (state.failing) return Promise.reject(new Error('save failed'));
      const current = records.get(id);
      if (current === undefined) return Promise.resolve(null);
      const next = update(current);
      records.set(id, next);
      return Promise.resolve(next);
    },
  };
  const { objects, storage } = createMemoryStorage();
  const denied = new Set<StudioProjectAction>();
  const handlers = createAuthoringMediaOperationHandlers(createAccess(denied, repository), storage);
  await projects.create(repository, { name: 'Media Project', template });
  await projects.save(repository, {
    expectedRevisionId: null,
    id: projectId,
    manifest: template === undefined ? manifest : createTemplateArtifact(template).manifest,
  });

  const manifestAsync = async () => {
    const draft = (await projects.read(repository, projectId))?.manifest.draft;
    if (!draft) throw new Error('Expected a saved draft.');
    return draft.manifest;
  };
  const revisionIdAsync = async () =>
    (await projects.read(repository, projectId))?.manifest.draft?.revisionId ?? '';
  const requestAsync = async (mediaId: string, revisionId?: string, body?: unknown) => ({
    body,
    headers: {},
    params: { mediaId, projectId, revisionId: revisionId ?? (await revisionIdAsync()) },
  });
  const saveAsync = async (next: AppManifest) =>
    projects.save(repository, {
      expectedRevisionId: await revisionIdAsync(),
      id: projectId,
      manifest: next,
    });

  return {
    denied,
    failSaves: () => {
      state.failing = true;
    },
    manifestAsync,
    objects,
    readAssetAsync: async (mediaId: string): Promise<MediaAsset | undefined> =>
      Object.entries((await manifestAsync()).media?.assets ?? {}).find(
        ([id]) => id === mediaId,
      )?.[1],
    referenceAsync: async (mediaId: string) => {
      const current = await manifestAsync();
      await saveAsync({
        ...current,
        screens: {
          ...current.screens,
          referencing: {
            id: 'referencing',
            name: 'Referencing',
            root: { id: 'hero-image', type: 'Image', props: { source: { mediaId } } },
          },
        },
      });
    },
    removeAsync: async (mediaId: string) =>
      handlers['templates.manifest.media.remove'](await requestAsync(mediaId)),
    resolveAsync: async (mediaId: string, revisionId?: string) =>
      handlers['storage.resolve'](await requestAsync(mediaId, revisionId)),
    revisionIdAsync,
    saveAsync,
    uploadAsync: async (body: unknown, revisionId?: string) =>
      handlers['storage.upload'](await requestAsync('', revisionId, body)),
    withoutScreenAsync: async () => {
      const current = await manifestAsync();
      const { referencing: _referencing, ...screens } = current.screens;
      return { ...current, screens };
    },
  };
}

/*** Allow every action except the denied ones against one repository. */
function createAccess(
  denied: ReadonlySet<StudioProjectAction>,
  repository?: ProjectRepository,
): StudioProjectAccess {
  const refusal = { ok: false, denial: { body: { error: 'forbidden' }, status: 403 } } as const;
  return {
    beginAsync: () =>
      Promise.resolve({
        ok: true,
        value: {
          allocateWorkspaceAsync: () => Promise.resolve(refusal),
          authorizeAsync: ({ action }) =>
            Promise.resolve(
              denied.has(action) || repository === undefined
                ? refusal
                : {
                    ok: true,
                    value: {
                      openRepositoryAsync: () => Promise.resolve({ ok: true, value: repository }),
                    },
                  },
            ),
          authorizeMaterializationAsync: () => Promise.resolve(refusal),
          createMaterializer: () => {
            throw new Error('Materialization is not part of media operations.');
          },
          resolveMaterializedProjectRootAsync: () => Promise.resolve(refusal),
        },
      }),
  };
}

/*** Keep uploaded objects in memory behind the published Storage capabilities. */
function createMemoryStorage() {
  const objects = new Map<string, Uint8Array>();
  const storage: AuthoringMediaStorage = {
    list: () => Promise.resolve({ ok: true, data: { objects: [] } }),
    read: ({ bucket, path }) => {
      const body = objects.get(`${bucket}/${path}`);
      return Promise.resolve(
        body === undefined
          ? { ok: false, error: { code: 'not_found', message: 'Missing.' } }
          : { ok: true, data: { body, bucket, path, sizeBytes: body.byteLength } },
      );
    },
    remove: ({ bucket, path }) => {
      objects.delete(`${bucket}/${path}`);
      return Promise.resolve({ ok: true });
    },
    resolve: () =>
      Promise.resolve({ ok: false, error: { code: 'unsupported', message: 'Unsupported.' } }),
    upload: ({ body, bucket, path }) => {
      objects.set(`${bucket}/${path}`, body);
      return Promise.resolve({ ok: true, data: { asset: { bucket, path } } });
    },
  };
  return { objects, storage };
}
