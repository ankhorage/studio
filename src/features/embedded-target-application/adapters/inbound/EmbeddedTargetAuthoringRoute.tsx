import type { StateAdapter } from '@ankhorage/contracts';
import {
  ExpoAuthoringRouteScreen,
  resolveExpoAuthoringRouteDelivery,
} from '@ankhorage/expo-runtime/route-delivery';
import { resolveExpoRouterRoute } from '@ankhorage/navigator';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';
import { Text } from '@ankhorage/zora';
import { type RouteProp, useRoute } from '@react-navigation/native';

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
  const routeParameters = useAuthoringRouteParameters();
  if (projectId === undefined || revisionId === undefined) {
    return <Text>Live authoring is unavailable outside an active project revision.</Text>;
  }
  const configuration = createLiveAuthoringConfiguration(
    manifest,
    projectId,
    revisionId,
    routeParameters,
  );
  if (configuration === undefined)
    return <Text>{`Authoring route '${screenId}' has no current canonical screen context.`}</Text>;
  const route = configuration.routes.find(({ id }) => id === screenId);
  if (route === undefined) return <Text>{`Authoring route '${screenId}' is unavailable.`}</Text>;
  const resolvedRoute = resolveExpoRouterRoute({
    id: route.id,
    parameters: routeParametersFor(route.id),
    pathname: route.pathname,
  });
  const delivery = resolveExpoAuthoringRouteDelivery(configuration, {
    capabilityExecutor: scope.authoringExecutor,
    componentRegistry: scope.registry,
    manifest,
    projectRevision: { projectId, revisionId },
    route: resolvedRoute,
    routeParameters,
    selectedNodes: resolveSelectedNodes(manifest, routeParameters.nodeId, routeParameters.screenId),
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
  nodeId: string | undefined,
  screenId: string | undefined,
) {
  if (nodeId === undefined) return {};
  const result = resolveManifestUiNode(manifest, nodeId, screenId);
  return result.status === 'resolved' ? { [nodeId]: result.resolved.node } : {};
}

/*** Read only the canonical dynamic values declared by the active Navigator authoring route. */
function useAuthoringRouteParameters(): { readonly nodeId?: string; readonly screenId?: string } {
  const route = useRoute<AuthoringRoute>();
  const { nodeId, screenId } = route.params ?? {};
  return {
    ...(screenId === undefined ? {} : { screenId }),
    ...(nodeId === undefined ? {} : { nodeId }),
  };
}

interface AuthoringRouteParameters {
  readonly nodeId?: string;
  readonly screenId?: string;
}
type AuthoringRoute = RouteProp<
  Record<'authoring', AuthoringRouteParameters | undefined>,
  'authoring'
>;

/*** Declare each Templates path parameter exactly once through Navigator's published route contract. */
function routeParametersFor(routeId: string) {
  return routeId === 'screen-detail'
    ? [{ location: 'path' as const, name: 'screenId' }]
    : routeId === 'properties' || routeId === 'bindings'
      ? [{ location: 'path' as const, name: 'nodeId' }]
      : [];
}
