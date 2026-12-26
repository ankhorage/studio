import type { AppManifest } from '@ankhorage/contracts';

/*** Project published API operation declarations without treating them as owner authorization. */
export function createApiAdminWorkflowPresentation(manifest: AppManifest) {
  const operations = Object.values(manifest.infra.apis ?? {}).flatMap((api) =>
    Object.values(api.endpoints).flatMap((endpoint) =>
      Object.values(endpoint.operations).map((operation) => ({
        apiId: api.id,
        apiName: api.name,
        endpointId: endpoint.id,
        endpointName: endpoint.name,
        intent: operation.intent,
        method: operation.method,
        operationId: operation.id,
        path: operation.path ?? endpoint.path,
        protocol: operation.protocol,
      })),
    ),
  );

  return {
    operations,
    reason:
      'The published manifest declares API operations, but no owner authorization or lifecycle descriptor is available for an API or admin workflow.',
    status: 'unavailable' as const,
  };
}
