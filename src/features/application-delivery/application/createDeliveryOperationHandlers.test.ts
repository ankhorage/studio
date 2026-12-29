import { expect, test } from 'bun:test';

import type { StudioProjectSession } from '../../studio-project-host/ports/StudioProjectAccess';

import { createDeliveryOperationHandlers } from './createDeliveryOperationHandlers';

test('rejects an unconfigured environment before opening an access session', async () => {
  const handlers = createDeliveryOperationHandlers({
    beginAsync: () => {
      throw new Error('An invalid environment must not reach the host.');
    },
  });
  const request = {
    headers: {},
    params: { environment: 'preview', projectId: 'project-a', revisionId: 'revision-a' },
  };
  expect(await handlers['infra.plan'](request)).toEqual({
    status: 400,
    body: { error: 'environment_invalid' },
  });
});

test('refuses local mutations without a server-side mutation grant, even with client approval', async () => {
  const handlers = createDeliveryOperationHandlers({
    beginAsync: () => {
      throw new Error('Unavailable mutation authorization must not reach the host.');
    },
  });
  const request = {
    headers: {},
    params: { environment: 'local', projectId: 'project-a', revisionId: 'revision-a' },
  };
  const approvedRequest = { ...request, body: { approved: true } };
  const refusal = {
    status: 503,
    body: { error: 'infra_mutation_authorization_unavailable' },
  };
  expect(await handlers['infra.generate'](approvedRequest)).toEqual(refusal);
  expect(await handlers['infra.up'](approvedRequest)).toEqual(refusal);
  expect(await handlers['infra.down'](approvedRequest)).toEqual(refusal);
});

test('authorizes materialized inspection and planning with their respective actions', async () => {
  const actions: string[] = [];
  const refusal = { status: 403, body: { error: 'forbidden' } } as const;
  const session: StudioProjectSession = {
    authorizeAsync: ({ action }) => {
      actions.push(action);
      return Promise.resolve({ ok: false, denial: refusal });
    },
    authorizeMaterializationAsync: () =>
      Promise.reject(new Error('Denied operations must not materialize.')),
    allocateWorkspaceAsync: () =>
      Promise.reject(new Error('Denied operations must not allocate a workspace.')),
    resolveMaterializedProjectRootAsync: () =>
      Promise.reject(new Error('Denied operations must not resolve a project root.')),
    resolveMaterializedRevisionRootAsync: () =>
      Promise.reject(new Error('Denied operations must not resolve a revision root.')),
    createMaterializer: () => {
      throw new Error('Denied operations must not create a materializer.');
    },
  };
  const handlers = createDeliveryOperationHandlers({
    beginAsync: () => Promise.resolve({ ok: true, value: session }),
  });
  const request = {
    headers: {},
    params: { environment: 'local', projectId: 'project-a', revisionId: 'revision-a' },
  };
  expect(await handlers['infra.validate'](request)).toEqual(refusal);
  expect(await handlers['infra.status'](request)).toEqual(refusal);
  expect(await handlers['infra.outputs'](request)).toEqual(refusal);
  expect(await handlers['deploy.inspect'](request)).toEqual(refusal);
  expect(await handlers['infra.plan'](request)).toEqual(refusal);
  expect(await handlers['deploy.release.plan'](request)).toEqual(refusal);
  expect(
    await handlers['deploy.target.plan']({
      ...request,
      params: { ...request.params, target: 'web' },
    }),
  ).toEqual(refusal);
  expect(actions).toEqual([
    'delivery.inspect',
    'delivery.inspect',
    'delivery.inspect',
    'delivery.inspect',
    'delivery.plan',
    'delivery.plan',
    'delivery.plan',
  ]);
});

test('rejects an invalid store build intent before owner inspection', async () => {
  const handlers = createDeliveryOperationHandlers({
    beginAsync: () => {
      throw new Error('An invalid store intent must not reach the host.');
    },
  });
  expect(
    await handlers['deploy.target.plan']({
      headers: {},
      params: { projectId: 'project-a', revisionId: 'revision-a', target: 'android' },
      body: { buildProfile: 'production', releaseStatus: 'completed', track: 'unknown' },
    }),
  ).toEqual({ status: 400, body: { error: 'android_intent_invalid' } });
});
