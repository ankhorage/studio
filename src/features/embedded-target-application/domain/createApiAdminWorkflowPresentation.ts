import type { AppManifest } from '@ankhorage/contracts';

/*** Project published API declarations without treating them as owner authorization. */
export function createApiAdminWorkflowPresentation(manifest: AppManifest) {
  return {
    apis: Object.values(manifest.infra.apis ?? {}).map(presentApi),
    reason:
      'The published manifest declares API operations, but no owner authorization or lifecycle descriptor is available for an API or admin workflow.',
    status: 'unavailable' as const,
  };
}

type ApiDeclaration = NonNullable<AppManifest['infra']['apis']>[string];

/*** Present one API declaration with its operations grouped by declaring endpoint. */
function presentApi(api: ApiDeclaration) {
  return {
    description: api.description,
    endpoints: Object.values(api.endpoints).map((endpoint) => ({
      id: endpoint.id,
      name: endpoint.name ?? endpoint.id,
      operations: Object.values(endpoint.operations).map((operation) => ({
        intent: operation.intent,
        key: `${endpoint.id}:${operation.id}`,
        method: operation.method,
        operationId: operation.id,
        path: operation.path ?? endpoint.path,
        protocol: operation.protocol,
      })),
    })),
    id: api.id,
    location: presentLocation(api),
    name: api.name ?? api.id,
    origin: api.origin,
    protocol: api.protocol,
  };
}

/*** Name the address an API declares, which depends on its origin and protocol. */
function presentLocation(api: ApiDeclaration) {
  if (api.origin === 'internal') return { label: 'Base path', value: api.basePath };
  return api.protocol === 'rest'
    ? { label: 'Base URL', value: api.baseUrl }
    : { label: 'Endpoint URL', value: api.endpointUrl };
}
