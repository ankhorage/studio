import type { ComposeAuthorizedApiRuntimeOptions } from '@ankhorage/api-fastify';
import { CAPABILITIES as apmCapabilities } from '@ankhorage/apm/capabilities';
import type { InternalRestApiDefinition } from '@ankhorage/contracts/data';
import { CAPABILITIES as deployCapabilities } from '@ankhorage/deploy/capabilities';
import { CAPABILITIES as infraCapabilities } from '@ankhorage/infra/capabilities';
import { CAPABILITIES as projectCapabilities } from '@ankhorage/projects/capabilities';
import { CAPABILITIES as storageCapabilities } from '@ankhorage/storage/capabilities';
import { CAPABILITIES as templateCapabilities } from '@ankhorage/templates';

import type { AuthoringMediaStorage } from '@/types/authoringMedia';
import type { StudioResponse } from '@/types/studioOperation';

import { createDeliveryOperationHandlers } from '../../application-delivery/application/createDeliveryOperationHandlers';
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
    deliveryConfiguration: {
      id: 'delivery-configuration',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/delivery/configuration',
      operations: {
        'delivery.configuration': {
          id: 'delivery.configuration',
          protocol: 'http',
          intent: 'read',
          method: 'GET',
        },
      },
    },
    deliveryEnvironmentValidate: {
      id: 'delivery-environment-validate',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/delivery/environments/:environment/validate',
      operations: {
        'infra.validate': {
          id: 'infra.validate',
          protocol: 'http',
          intent: 'action',
          method: 'GET',
        },
      },
    },
    deliveryEnvironmentPlan: {
      id: 'delivery-environment-plan',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/delivery/environments/:environment/plan',
      operations: {
        'infra.plan': { id: 'infra.plan', protocol: 'http', intent: 'action', method: 'GET' },
      },
    },
    deliveryEnvironmentStatus: {
      id: 'delivery-environment-status',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/delivery/environments/:environment/status',
      operations: {
        'infra.status': { id: 'infra.status', protocol: 'http', intent: 'action', method: 'GET' },
      },
    },
    deliveryEnvironmentOutputs: {
      id: 'delivery-environment-outputs',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/delivery/environments/:environment/outputs',
      operations: {
        'infra.outputs': { id: 'infra.outputs', protocol: 'http', intent: 'action', method: 'GET' },
      },
    },
    deliveryEnvironmentGenerate: {
      id: 'delivery-environment-generate',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/delivery/environments/:environment/generate',
      operations: {
        'infra.generate': {
          id: 'infra.generate',
          protocol: 'http',
          intent: 'action',
          method: 'POST',
        },
      },
    },
    deliveryEnvironmentUp: {
      id: 'delivery-environment-up',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/delivery/environments/:environment/up',
      operations: {
        'infra.up': { id: 'infra.up', protocol: 'http', intent: 'action', method: 'POST' },
      },
    },
    deliveryEnvironmentDown: {
      id: 'delivery-environment-down',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/delivery/environments/:environment/down',
      operations: {
        'infra.down': { id: 'infra.down', protocol: 'http', intent: 'action', method: 'POST' },
      },
    },
    deliveryDeployment: {
      id: 'delivery-deployment',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/delivery/deployment',
      operations: {
        'deploy.inspect': { id: 'deploy.inspect', protocol: 'http', intent: 'read', method: 'GET' },
      },
    },
    deliveryReleasePlan: {
      id: 'delivery-release-plan',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/delivery/release/plan',
      operations: {
        'deploy.release.plan': {
          id: 'deploy.release.plan',
          protocol: 'http',
          intent: 'action',
          method: 'GET',
        },
      },
    },
    deliveryTargetPlan: {
      id: 'delivery-target-plan',
      kind: 'http',
      path: '/projects/:projectId/revisions/:revisionId/delivery/targets/:target/plan',
      operations: {
        'deploy.target.plan': {
          id: 'deploy.target.plan',
          protocol: 'http',
          intent: 'action',
          method: 'POST',
        },
      },
    },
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
    'delivery.configuration': {
      operationId: 'delivery.configuration',
      capability: 'infra.validate',
    },
    'infra.validate': { operationId: 'infra.validate', capability: 'infra.validate' },
    'infra.plan': { operationId: 'infra.plan', capability: 'infra.plan' },
    'infra.status': { operationId: 'infra.status', capability: 'infra.status' },
    'infra.outputs': { operationId: 'infra.outputs', capability: 'infra.outputs' },
    'infra.generate': { operationId: 'infra.generate', capability: 'infra.generate' },
    'infra.up': { operationId: 'infra.up', capability: 'infra.up' },
    'infra.down': { operationId: 'infra.down', capability: 'infra.down' },
    'deploy.inspect': { operationId: 'deploy.inspect', capability: 'deploy.inspect' },
    'deploy.release.plan': {
      operationId: 'deploy.release.plan',
      capability: 'deploy.release.plan',
    },
    'deploy.target.plan': { operationId: 'deploy.target.plan', capability: 'deploy.target.plan' },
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
    ...createDeliveryOperationHandlers(access),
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
        ...infraCapabilities,
        ...deployCapabilities,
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
