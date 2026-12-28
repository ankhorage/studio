import { expect, test } from 'bun:test';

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

test('requires explicit approval before starting a local environment', async () => {
  const handlers = createDeliveryOperationHandlers({
    beginAsync: () => {
      throw new Error('Unapproved execution must not reach the host.');
    },
  });
  const request = {
    headers: {},
    params: { environment: 'local', projectId: 'project-a', revisionId: 'revision-a' },
  };
  expect(await handlers['infra.up'](request)).toEqual({
    status: 403,
    body: { error: 'explicit_approval_required' },
  });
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
