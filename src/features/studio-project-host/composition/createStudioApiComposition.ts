import type { ComposeAuthorizedApiRuntimeOptions } from '@ankhorage/api-fastify';
import { CAPABILITIES as apmCapabilities } from '@ankhorage/apm/capabilities';
import type { InternalRestApiDefinition } from '@ankhorage/contracts/data';
import { CAPABILITIES as projectCapabilities } from '@ankhorage/projects/capabilities';
import { CAPABILITIES as storageCapabilities } from '@ankhorage/storage/capabilities';
import { CAPABILITIES as templateCapabilities } from '@ankhorage/templates';

import type { AuthoringMediaStorage } from '@/types/authoringMedia';
import type { StudioResponse } from '@/types/studioOperation';

import { createAuthoringMediaOperationHandlers } from '../../authoring-media/application/createAuthoringMediaOperationHandlers';
import { createProjectUpdateOperationHandlers } from '../../project-updates/adapters/inbound/createProjectUpdateOperationHandlers';
import { createStudioOperationHandlers } from '../application/createStudioOperationHandlers';
import type { StudioApiRequest, StudioProjectAccess } from '../ports/StudioProjectAccess';

const studioApiDefinition = {
  id: 'studio-workspace',
  origin: 'internal',
  protocol: 'rest',
  basePath: '/',
  endpoints: {
    templates: {
      id: 'templates',
      kind: 'http',
      path: '/templates',
      operations: {
        'templates.list': {
          id: 'templates.list',
          protocol: 'http',
          intent: 'action',
          method: 'GET',
          request: {
            parameters: [
              {
                name: 'query',
                location: 'query',
                required: false,
                schema: { type: 'string' },
              },
              {
                name: 'category',
                location: 'query',
                required: false,
                schema: { type: 'string' },
              },
              {
                name: 'distinct',
                location: 'query',
                required: false,
                schema: { type: 'string' },
              },
            ],
          },
        },
      },
    },
    template: {
      id: 'template',
      kind: 'http',
      path: '/templates/:category/:slug',
      operations: {
        'templates.inspect': {
          id: 'templates.inspect',
          protocol: 'http',
          intent: 'action',
          method: 'GET',
        },
      },
    },
    projects: {
      id: 'projects',
      kind: 'http',
      path: '/projects',
      operations: {
        'projects.list': {
          id: 'projects.list',
          protocol: 'http',
          intent: 'read',
          method: 'GET',
          request: {
            parameters: [
              { name: 'query', location: 'query', required: false, schema: { type: 'string' } },
            ],
          },
        },
        'projects.create': {
          id: 'projects.create',
          protocol: 'http',
          intent: 'create',
          method: 'POST',
        },
      },
    },
    project: {
      id: 'project',
      kind: 'http',
      path: '/projects/:projectId',
      operations: {
        'projects.read': {
          id: 'projects.read',
          protocol: 'http',
          intent: 'read',
          method: 'GET',
        },
        'projects.save': {
          id: 'projects.save',
          protocol: 'http',
          intent: 'update',
          method: 'PUT',
        },
        'projects.delete': {
          id: 'projects.delete',
          protocol: 'http',
          intent: 'delete',
          method: 'DELETE',
        },
      },
    },
    projectReload: {
      id: 'project-reload',
      kind: 'http',
      path: '/projects/:projectId/reload',
      operations: {
        'projects.reload': {
          id: 'projects.reload',
          protocol: 'http',
          intent: 'read',
          method: 'GET',
        },
      },
    },
    projectRevision: {
      id: 'project-revision',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId',
      operations: {
        'projects.revision': {
          id: 'projects.revision',
          protocol: 'http',
          intent: 'read',
          method: 'GET',
        },
      },
    },
    projectRestore: {
      id: 'project-restore',
      kind: 'http',
      path: '/projects/:projectId/restore',
      operations: {
        'projects.restore': {
          id: 'projects.restore',
          protocol: 'http',
          intent: 'update',
          method: 'PUT',
        },
      },
    },
    projectMaterialization: {
      id: 'project-materialization',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/materialize',
      operations: {
        'projects.materialize': {
          id: 'projects.materialize',
          protocol: 'http',
          intent: 'action',
          method: 'POST',
        },
      },
    },
    projectUpdateStatus: {
      id: 'project-update-status',
      kind: 'http',
      path: '/projects/:projectId/updates/status',
      operations: {
        'apm.status': { id: 'apm.status', protocol: 'http', intent: 'action', method: 'GET' },
      },
    },
    projectUpdateHealth: {
      id: 'project-update-health',
      kind: 'http',
      path: '/projects/:projectId/updates/health',
      operations: {
        'apm.health': { id: 'apm.health', protocol: 'http', intent: 'action', method: 'GET' },
      },
    },
    projectUpdatePlan: {
      id: 'project-update-plan',
      kind: 'http',
      path: '/projects/:projectId/updates/plan',
      operations: {
        'apm.plan': { id: 'apm.plan', protocol: 'http', intent: 'action', method: 'POST' },
      },
    },
    projectUpdateApply: {
      id: 'project-update-apply',
      kind: 'http',
      path: '/projects/:projectId/updates/apply',
      operations: {
        'apm.apply': { id: 'apm.apply', protocol: 'http', intent: 'action', method: 'POST' },
      },
    },
    projectUpdateVerify: {
      id: 'project-update-verify',
      kind: 'http',
      path: '/projects/:projectId/updates/verify',
      operations: {
        'apm.verify': { id: 'apm.verify', protocol: 'http', intent: 'action', method: 'POST' },
      },
    },
    'project-media': {
      id: 'project-media',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/media',
      operations: {
        'storage.upload': {
          id: 'storage.upload',
          protocol: 'http',
          intent: 'action',
          method: 'POST',
        },
      },
    },
    'project-media-asset': {
      id: 'project-media-asset',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/media/:mediaId',
      operations: {
        'storage.resolve': {
          id: 'storage.resolve',
          protocol: 'http',
          intent: 'read',
          method: 'GET',
        },
        'templates.manifest.media.remove': {
          id: 'templates.manifest.media.remove',
          protocol: 'http',
          intent: 'action',
          method: 'DELETE',
        },
      },
    },
  },
  handlers: {
    'templates.list': { operationId: 'templates.list', capability: 'templates.list' },
    'templates.inspect': { operationId: 'templates.inspect', capability: 'templates.inspect' },
    'projects.list': { operationId: 'projects.list', capability: 'projects.list' },
    'projects.create': { operationId: 'projects.create', capability: 'projects.create' },
    'projects.read': { operationId: 'projects.read', capability: 'projects.read' },
    'projects.save': { operationId: 'projects.save', capability: 'projects.save' },
    'projects.delete': { operationId: 'projects.delete', capability: 'projects.delete' },
    'projects.reload': { operationId: 'projects.reload', capability: 'projects.reload' },
    'projects.revision': { operationId: 'projects.revision', capability: 'projects.revision' },
    'projects.restore': { operationId: 'projects.restore', capability: 'projects.restore' },
    'projects.materialize': {
      operationId: 'projects.materialize',
      capability: 'projects.materialize',
    },
    'apm.status': { operationId: 'apm.status', capability: 'apm.status' },
    'apm.health': { operationId: 'apm.health', capability: 'apm.health' },
    'apm.plan': { operationId: 'apm.plan', capability: 'apm.plan' },
    'apm.apply': { operationId: 'apm.apply', capability: 'apm.apply' },
    'apm.verify': { operationId: 'apm.verify', capability: 'apm.verify' },
    'storage.upload': { operationId: 'storage.upload', capability: 'storage.upload' },
    'storage.resolve': { operationId: 'storage.resolve', capability: 'storage.resolve' },
    'templates.manifest.media.remove': {
      operationId: 'templates.manifest.media.remove',
      capability: 'templates.manifest.media.remove',
    },
  },
} satisfies InternalRestApiDefinition;

/*** Preserve the workspace server's established Fastify error response for owner failures. */
async function preserveFastifyErrorResponseAsync(
  operation: () => Promise<StudioResponse>,
): Promise<StudioResponse> {
  try {
    return await operation();
  } catch (error) {
    return {
      body: {
        error: 'Internal Server Error',
        message: error instanceof Error ? error.message : 'Internal Server Error',
        statusCode: 500,
      },
      status: 500,
    };
  }
}

/*** Resolve each request's access session once and reuse it for every later step of that request. */
function createRequestScopedAccess(access: StudioProjectAccess): StudioProjectAccess {
  // Keyed by the request object itself, so nothing outlives or crosses requests or callers.
  const sessions = new WeakMap<StudioApiRequest, ReturnType<StudioProjectAccess['beginAsync']>>();
  return {
    beginAsync: (request) => {
      const known = sessions.get(request);
      if (known !== undefined) return known;
      const begun = access.beginAsync(request);
      sessions.set(request, begun);
      return begun;
    },
  };
}

/*** Require a request whose verified context the access composition can open, before any operation. */
function createAuthenticatedRequestPolicy(
  access: StudioProjectAccess,
): ComposeAuthorizedApiRuntimeOptions['authorizeAsync'] {
  return async ({ request }) => (await access.beginAsync(request)).ok;
}

/*** Create the canonical Studio API composition; the gate and handlers share one session per request. */
export function createStudioApiComposition(
  composition: Readonly<{
    access: StudioProjectAccess;
    mediaStorage?: AuthoringMediaStorage;
  }>,
): ComposeAuthorizedApiRuntimeOptions {
  const access = createRequestScopedAccess(composition.access);
  const handlers = {
    ...createStudioOperationHandlers(access),
    ...createProjectUpdateOperationHandlers(access),
    ...createAuthoringMediaOperationHandlers(access, composition.mediaStorage),
  };
  return {
    definition: studioApiDefinition,
    context: { appId: 'studio', projectId: 'workspace' },
    authorizeAsync: createAuthenticatedRequestPolicy(access),
    resolveHandler: (request) => {
      const capability = [
        ...projectCapabilities,
        ...templateCapabilities,
        ...apmCapabilities,
        ...storageCapabilities,
      ].find((candidate) => candidate.id === request.declaration.capability);
      const handler = Object.entries(handlers).find(
        ([operationId]) => operationId === request.binding.operationId,
      )?.[1];
      if (capability === undefined || handler === undefined) return undefined;
      return {
        capability,
        approval: {
          operationId: request.binding.operationId,
          intent: request.binding.operation.intent,
          method: request.binding.method,
          capabilityId: capability.id,
          owner: capability.owner,
          scope: request.context,
        },
        handler: async (apiRequest) =>
          preserveFastifyErrorResponseAsync(async () => handler(apiRequest)),
      };
    },
  };
}
