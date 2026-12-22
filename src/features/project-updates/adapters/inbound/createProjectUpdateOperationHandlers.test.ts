import * as projectsModule from '@ankhorage/projects';
import { beforeEach, expect, mock, test } from 'bun:test';

import type { StudioProjectAccess } from '../../../studio-project-host/ports/StudioProjectAccess';

const applied: unknown[] = [];
const verified: unknown[] = [];
const reviewedPlan = {
  artifacts: [],
  blockers: [],
  complete: true,
  diagnostics: [],
  effects: [],
  executor: { apmVersion: '0.8.72', runtime: 'node' as const },
  files: [],
  findings: [],
  id: 'reviewed-plan',
  inputFingerprint: { availabilityCheckedAt: [], statusSchemaVersion: 1, value: 'fingerprint' },
  operation: 'plan' as const,
  packages: [],
  policy: {
    dependencyUpdates: 'safe' as const,
    maxGeneratorIterations: 1,
    repairInstallations: false,
    repairProjections: false,
    selections: [],
  },
  rootPath: '/trusted/project-a',
  schemaVersion: 2 as const,
  steps: [],
  targets: [],
};

await mock.module('@ankhorage/apm/node', () => ({
  applyProjectAsync: (input: unknown) => {
    applied.push(input);
    return Promise.resolve({
      blockers: [{ code: 'apply.plan-stale' }],
      complete: false,
      diagnostics: [{ message: 'Plan freshness changed.' }],
      operation: 'apply',
      operationId: 'operation-a',
      rootPath: '/trusted/project-a',
      schemaVersion: 1,
      status: 'blocked',
    });
  },
  planProjectAsync: () => Promise.resolve(reviewedPlan),
  statusProjectAsync: () => Promise.resolve({ complete: true }),
  verifyProjectAsync: (input: unknown) => {
    verified.push(input);
    return Promise.resolve({
      checks: [{ id: 'operation:completed', status: 'failed' }],
      diagnostics: [],
      findings: [],
      followUp: [],
      operation: 'verify',
      operationId: 'operation-a',
      rootPath: '/trusted/project-a',
      schemaVersion: 1,
      verified: false,
    });
  },
}));

await mock.module('@ankhorage/projects', () => ({
  ...projectsModule,
  projects: { ...projectsModule.projects, read: () => Promise.resolve({ id: 'project-a' }) },
}));

const { createProjectUpdateOperationHandlers } =
  await import('./createProjectUpdateOperationHandlers');

/*** Compose an authorized project host whose materialized root is selected only from the project identity. */
function createAccess(): StudioProjectAccess {
  return {
    beginAsync: () =>
      Promise.resolve({
        ok: true,
        value: {
          allocateWorkspaceAsync: () =>
            Promise.resolve({ ok: false, denial: { body: { error: 'unused' }, status: 503 } }),
          authorizeAsync: () =>
            Promise.resolve({
              ok: true,
              value: {
                openRepositoryAsync: () => Promise.resolve({ ok: true, value: {} as never }),
              },
            }),
          authorizeMaterializationAsync: () =>
            Promise.resolve({ ok: false, denial: { body: { error: 'unused' }, status: 503 } }),
          createMaterializer: (() => ({})) as never,
          resolveMaterializedProjectRootAsync: (projectId) =>
            Promise.resolve({ ok: true, value: `/trusted/${projectId}` }),
        },
      }),
  };
}

const permissions = { externalEffects: false, lifecycleScripts: false, ownerCode: false };
const request = (projectId: string, body?: unknown) => ({
  body,
  headers: {},
  params: { projectId },
});

beforeEach(() => {
  applied.splice(0);
  verified.splice(0);
});

test('executes only the server-held plan for the resolved project and preserves a blocked owner result', async () => {
  const handlers = createProjectUpdateOperationHandlers(createAccess());
  const planned = await handlers['apm.plan'](
    request('project-a', { policy: { dependencyUpdates: 'safe' } }),
  );
  const response = await handlers['apm.apply'](
    request('project-a', { permissions, planId: (planned.body as typeof reviewedPlan).id }),
  );

  expect(response.status).toBeUndefined();
  expect(response.body).toMatchObject({ operationId: 'operation-a', status: 'blocked' });
  expect(applied).toEqual([{ mode: 'start', permissions, plan: reviewedPlan }]);
});

test('rejects caller-provided plans and plan identities from another project before applying', async () => {
  const handlers = createProjectUpdateOperationHandlers(createAccess());
  await handlers['apm.plan'](request('project-a', {}));

  expect(
    await handlers['apm.apply'](request('project-a', { permissions, plan: reviewedPlan })),
  ).toEqual({ body: { error: 'invalid_project_update_request' }, status: 400 });
  expect(
    await handlers['apm.apply'](request('project-b', { permissions, planId: reviewedPlan.id })),
  ).toEqual({ body: { error: 'invalid_project_update_request' }, status: 400 });
  expect(applied).toEqual([]);
});

test('preserves an unverified owner result and its authoritative operation identity', async () => {
  const handlers = createProjectUpdateOperationHandlers(createAccess());
  const response = await handlers['apm.verify'](
    request('project-a', { operationId: 'operation-a' }),
  );

  expect(response.status).toBeUndefined();
  expect(response.body).toMatchObject({ operationId: 'operation-a', verified: false });
  expect(verified).toEqual([{ operationId: 'operation-a', rootPath: '/trusted/project-a' }]);
});
