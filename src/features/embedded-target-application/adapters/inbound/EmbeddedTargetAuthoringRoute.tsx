import type { StateAdapter } from '@ankhorage/contracts';
import {
  ExpoAuthoringRouteScreen,
  resolveExpoAuthoringRouteDelivery,
} from '@ankhorage/expo-runtime/route-delivery';
import { resolveExpoRouterRoute } from '@ankhorage/navigator';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';
import { Text } from '@ankhorage/zora';

import type { EmbeddedTargetScope } from '@/types/embeddedTargetApplication';

import { createLiveAuthoringConfiguration } from '../../domain/createLiveAuthoringConfiguration';

/*** Deliver one static Templates authoring route with the active Studio draft and scoped edit authority. */
export function EmbeddedTargetAuthoringRoute({
  authoringStateAdapter,
  scope,
  screenId,
}: {
  readonly authoringStateAdapter: StateAdapter | undefined;
  readonly scope: EmbeddedTargetScope;
  readonly screenId: string;
}) {
  const { manifest, projectId, revisionId } = scope;
  if (projectId === undefined || revisionId === undefined) {
    return <Text>Live authoring is unavailable outside an active project revision.</Text>;
  }
  const configuration = createLiveAuthoringConfiguration(manifest, projectId, revisionId);
  const route = configuration.routes.find(({ id }) => id === screenId);
  if (route === undefined) return <Text>{`Authoring route '${screenId}' is unavailable.`}</Text>;
  const resolvedRoute = resolveExpoRouterRoute({
    id: route.id,
    parameters: [],
    pathname: route.pathname,
  });
  const delivery = resolveExpoAuthoringRouteDelivery(configuration, {
    capabilityExecutor: scope.authoringExecutor,
    componentRegistry: scope.registry,
    manifest,
    projectRevision: { projectId, revisionId },
    route: resolvedRoute,
    routeParameters: {},
    selectedNodes: resolveSelectedNodes(manifest, scope.selectedComponentId),
    stateAdapter: authoringStateAdapter,
  });

  return delivery.status === 'available' ? (
    <ExpoAuthoringRouteScreen delivery={delivery} />
  ) : (
    <Text>{delivery.reason}</Text>
  );
}

/*** Project the existing Runtime selection into the owner-published live authoring context. */
function resolveSelectedNodes(
  manifest: EmbeddedTargetScope['manifest'],
  selectedComponentId: string | undefined,
) {
  if (selectedComponentId === undefined) return {};
  const result = resolveManifestUiNode(manifest, selectedComponentId);
  return result.status === 'resolved' ? { [selectedComponentId]: result.resolved.node } : {};
}
