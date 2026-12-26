import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';
import { createLocalRuntimeOperationTransport } from '@ankhorage/expo-runtime/local-operation-transport';
import type {
  ExpoMediaPickerInput,
  ExpoMediaPickerResult,
} from '@ankhorage/expo-runtime/media-picker';
import { createRuntimeApiCapabilityExecutor } from '@ankhorage/runtime';

import manifest from '@/ankh.manifest';

import { createAuthoringMediaStorageExecutor } from './createAuthoringMediaStorageExecutor';

const scope = { projectId: 'project-1', revisionId: 'revision-1' };
const saved = { id: 'project-1', manifest: { draft: { manifest: {}, revisionId: 'revision-2' } } };
const hero = {
  id: 'hero',
  kind: 'image',
  name: 'Hero',
  source: { bucket: 'authoring-media', kind: 'storage', path: 'project-1/object' },
} as const;
const withHero = { ...manifest, media: { assets: { hero } } } satisfies AppManifest;
const picked: ExpoMediaPickerResult = {
  ok: true,
  selection: {
    body: new Uint8Array([1, 2, 3]),
    contentType: 'image/png',
    kind: 'image',
    name: 'photo.png',
  },
};
const upload = { contentType: 'image/png', data: 'AQID', fileName: 'photo.png', kind: 'image' };

test('imports picked media through the declared Studio upload operation', async () => {
  const host = createHost(picked);

  expect(await host.execute({ capability: 'storage.upload', input: scope })).toEqual({
    data: null,
    ok: true,
  });
  expect(host.requests).toEqual([
    {
      body: { ...upload, name: 'photo.png' },
      method: 'POST',
      url: 'http://127.0.0.1:3333/projects/project-1/revisions/revision-1/media',
    },
  ]);
  expect(host.stored).toEqual([saved]);
});

test('replaces a stored asset under its identity, kind and name', async () => {
  const host = createHost(picked);

  await host.execute({
    capability: 'storage.upload',
    input: { ...scope, kind: 'image', mediaId: 'hero', name: 'Hero' },
  });

  expect(host.picks).toEqual([{ mediaKinds: ['image'], source: 'file' }]);
  expect(host.requests[0]?.body).toEqual({ ...upload, mediaId: 'hero', name: 'Hero' });
});

test('uploads nothing for a cancelled pick or a request outside the loaded revision', async () => {
  const cancelled = createHost({ ok: false, reason: 'cancelled' });
  expect(await cancelled.execute({ capability: 'storage.upload', input: scope })).toMatchObject({
    ok: true,
  });

  const stale = createHost(picked);
  for (const input of [
    { ...scope, revisionId: 'revision-0' },
    { ...scope, kind: 'image', mediaId: 'missing' },
    { ...scope, kind: 'video', mediaId: 'hero' },
  ]) {
    expect(await stale.execute({ capability: 'storage.upload', input })).toMatchObject({
      ok: false,
    });
  }
  expect([...cancelled.requests, ...stale.requests, ...stale.picks]).toEqual([]);
});

test('keeps the draft unchanged when the host refuses the upload', async () => {
  const host = createHost(picked, 409);

  expect(await host.execute({ capability: 'storage.upload', input: scope })).toMatchObject({
    ok: false,
  });
  expect(host.stored).toEqual([]);
  expect(host.pending.current).toBe(false);
});

test('refuses other mutations while an upload is pending', async () => {
  const host = createHost(picked);
  host.pending.current = true;

  expect(
    await host.execute({ capability: 'templates.manifest.media.remove', input: scope }),
  ).toMatchObject({ ok: false });
});

/*** Run the executor over the published API transport with an in-memory host and picker. */
function createHost(result: ExpoMediaPickerResult, status = 201) {
  const requests: { body: unknown; method: string | undefined; url: string }[] = [];
  const picks: ExpoMediaPickerInput[] = [];
  const stored: unknown[] = [];
  const pending = { current: false };
  const apis = manifest.infra.apis ?? {};
  const execute = createAuthoringMediaStorageExecutor({
    ...scope,
    baseExecutor: () => Promise.resolve({ data: null, ok: true }),
    executeCapability: createRuntimeApiCapabilityExecutor({
      apis,
      operationTransport: createLocalRuntimeOperationTransport({
        apis,
        fetch: Object.assign(
          (url: RequestInfo | URL, init?: RequestInit) => {
            requests.push({
              body: JSON.parse(typeof init?.body === 'string' ? init.body : 'null') as unknown,
              method: init?.method,
              url: url instanceof Request ? url.url : url.toString(),
            });
            return Promise.resolve(Response.json(saved, { status }));
          },
          { preconnect: () => undefined },
        ),
        host: 'http://127.0.0.1:3333',
      }),
    }),
    manifest: withHero,
    onProjectStored: (project) => stored.push(project),
    pending,
    pickAsync: (input) => {
      picks.push(input);
      return Promise.resolve(result);
    },
  });
  return { execute, pending, picks, requests, stored };
}
