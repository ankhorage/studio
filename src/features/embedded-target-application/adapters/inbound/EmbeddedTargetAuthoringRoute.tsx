import type { StateAdapter } from '@ankhorage/contracts';
import {
  ExpoAuthoringRouteScreen,
  resolveExpoAuthoringRouteDelivery,
} from '@ankhorage/expo-runtime/route-delivery';
import { resolveExpoRouterRoute } from '@ankhorage/navigator';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';
import { Text } from '@ankhorage/zora';
import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { ScreenManagement } from '@/features/screen-management/adapters/inbound/ScreenManagement';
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
  const navigation = useNavigation<AuthoringNavigation>();
  const routeParameters = useAuthoringRouteParameters();
  if (projectId === undefined || revisionId === undefined) {
    return <Text>Live authoring is unavailable outside an active project revision.</Text>;
  }
  const configuration = createLiveAuthoringConfiguration(
    manifest,
    projectId,
    revisionId,
    routeParameters,
    scope.authoringExecutor !== undefined,
  );
  const route = configuration.routes.find(({ id }) => id === screenId);
  if (route === undefined) return <Text>{`Authoring route '${screenId}' is unavailable.`}</Text>;
  if (screenId === 'screens') {
    return (
      <ScreenManagement
        onSelectScreen={(selectedScreenId) => {
          const screenDetailRoute = resolveExpoRouterRoute({
            id: 'screen-detail',
            parameters: [{ location: 'path', name: 'screenId' }],
            pathname: '/ankh/screens/:screenId',
          });
          navigation.navigate(screenDetailRoute.id, { screenId: selectedScreenId });
        }}
        scope={scope}
      />
    );
  }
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

/** The embedded target navigator owns authoring-route navigation; this surface only supplies canonical route identity. */
interface AuthoringNavigation {
  navigate(name: string, params?: object): void;
}

/*** Declare each Templates path parameter exactly once through Navigator's published route contract. */
function routeParametersFor(routeId: string) {
  return routeId === 'screen-detail'
    ? [{ location: 'path' as const, name: 'screenId' }]
    : routeId === 'properties' || routeId === 'bindings'
      ? [{ location: 'path' as const, name: 'nodeId' }]
      : [];
}
