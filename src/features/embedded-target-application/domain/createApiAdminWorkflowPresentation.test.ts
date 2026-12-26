import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';

import { createApiAdminWorkflowPresentation } from './createApiAdminWorkflowPresentation';

test('projects published manifest operation metadata without granting workflow access', () => {
  const presentation = createApiAdminWorkflowPresentation(manifest);

  expect(presentation.status).toBe('unavailable');
  expect(presentation.reason).toContain('no owner authorization or lifecycle descriptor');
  expect(presentation.operations).toContainEqual({
    apiId: 'studio-workspace',
    apiName: undefined,
    endpointId: 'projects',
    endpointName: undefined,
    intent: 'read',
    method: 'GET',
    operationId: 'projects.list',
    path: '/projects',
    protocol: 'http',
  });
});

test('keeps the unavailable workflow state explicit when the manifest has no API declarations', () => {
  const presentation = createApiAdminWorkflowPresentation({
    ...manifest,
    infra: { ...manifest.infra, apis: undefined },
  });

  expect(presentation).toMatchObject({
    operations: [],
    status: 'unavailable',
  });
});
