import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';

import { createApiAdminWorkflowPresentation } from './createApiAdminWorkflowPresentation';

test('projects published manifest API metadata without granting workflow access', () => {
  const presentation = createApiAdminWorkflowPresentation(manifest);

  expect(presentation.status).toBe('unavailable');
  expect(presentation.reason).toContain('no owner authorization or lifecycle descriptor');

  const api = presentation.apis.find(({ id }) => id === 'studio-workspace');
  expect(api).toMatchObject({
    location: { label: 'Base path', value: '/' },
    name: 'studio-workspace',
    origin: 'internal',
    protocol: 'rest',
  });
  expect(api?.endpoints.find(({ id }) => id === 'projects')?.operations).toContainEqual({
    intent: 'read',
    key: 'projects:projects.list',
    method: 'GET',
    operationId: 'projects.list',
    path: '/projects',
    protocol: 'http',
  });
});

test('names the declared address of external APIs and leaves undeclared values absent', () => {
  const presentation = createApiAdminWorkflowPresentation({
    ...manifest,
    infra: {
      ...manifest.infra,
      apis: {
        graph: {
          endpointUrl: 'https://example.test/graphql',
          endpoints: {
            query: {
              id: 'query',
              kind: 'graphql',
              operations: {
                'items.query': { id: 'items.query', intent: 'read', protocol: 'graphql' },
              },
            },
          },
          id: 'graph',
          origin: 'external',
          protocol: 'graphql',
        },
        rest: {
          baseUrl: 'https://example.test/api',
          endpoints: {},
          id: 'rest',
          name: 'Example REST',
          origin: 'external',
          protocol: 'rest',
        },
      },
    },
  });

  expect(presentation.apis.map(({ location }) => location)).toEqual([
    { label: 'Endpoint URL', value: 'https://example.test/graphql' },
    { label: 'Base URL', value: 'https://example.test/api' },
  ]);
  expect(presentation.apis[0]?.endpoints[0]?.operations[0]).toMatchObject({
    method: undefined,
    path: undefined,
  });
  expect(presentation.apis[1]?.name).toBe('Example REST');
});

test('keeps the unavailable workflow state explicit when the manifest has no API declarations', () => {
  const presentation = createApiAdminWorkflowPresentation({
    ...manifest,
    infra: { ...manifest.infra, apis: undefined },
  });

  expect(presentation).toMatchObject({ apis: [], status: 'unavailable' });
  expect(presentation.reason).toBe(
    'This manifest declares no APIs, so lifecycle administration is unavailable.',
  );
});

test('does not claim operations exist when declared APIs have none', () => {
  const presentation = createApiAdminWorkflowPresentation({
    ...manifest,
    infra: {
      ...manifest.infra,
      apis: {
        empty: {
          baseUrl: 'https://example.test/api',
          endpoints: {},
          id: 'empty',
          origin: 'external',
          protocol: 'rest',
        },
      },
    },
  });

  expect(presentation.reason).toBe(
    'This manifest declares no API operations, so lifecycle administration is unavailable.',
  );
});
