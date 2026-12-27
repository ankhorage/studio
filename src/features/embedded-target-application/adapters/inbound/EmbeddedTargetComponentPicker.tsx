import { memo } from 'react';

import type { StateAdapter } from '@ankhorage/contracts';
import {
  ExpoAuthoringRouteScreen,
  resolveExpoAuthoringRouteDelivery,
} from '@ankhorage/expo-runtime/route-delivery';
import { resolveExpoRouterRoute } from '@ankhorage/navigator';

import type {
  EmbeddedTargetAuthoringRouteParameters,
  EmbeddedTargetScope,
} from '@/types/embeddedTargetApplication';

import { composeComponentPicker } from '../../domain/composeComponentPicker';
import { createAuthoringRouteParameters } from '../../domain/createAuthoringRouteParameters';
import { createLiveAuthoringConfiguration } from '../../domain/createLiveAuthoringConfiguration';

import { useComponentPicker } from './useComponentPicker';

/***
 * Deliver the component picker of the selected node apart from the property form. It is memoized on
 * its stable inputs, so typing into the form never re-renders the component catalog.
 */
export const EmbeddedTargetComponentPicker = memo(function EmbeddedTargetComponentPicker({
  authoringStateAdapter,
  routeParameters,
  scope,
}: {
  readonly authoringStateAdapter: StateAdapter | undefined;
  readonly routeParameters: EmbeddedTargetAuthoringRouteParameters;
  readonly scope: EmbeddedTargetScope;
}) {
  const { manifest, projectId, revisionId } = scope;
  const components = useComponentPicker(
    scope,
    authoringStateAdapter,
    scope.authoringExecutor,
    routeParameters,
  );
  if (projectId === undefined || revisionId === undefined || components.picker === undefined)
    return null;
  const configuration = createLiveAuthoringConfiguration(
    manifest,
    projectId,
    revisionId,
    routeParameters,
    scope.authoringExecutor !== undefined,
  );
  const route = configuration.routes.find(({ id }) => id === 'properties');
  if (route === undefined) return null;
  const delivery = resolveExpoAuthoringRouteDelivery(
    composeComponentPicker(configuration, components.picker()),
    {
      capabilityExecutor: components.capabilityExecutor,
      componentRegistry: scope.registry,
      manifest,
      projectRevision: { projectId, revisionId },
      route: resolveExpoRouterRoute({
        id: route.id,
        parameters: createAuthoringRouteParameters(route.id),
        pathname: route.pathname,
      }),
      routeParameters,
      selectedNodes: {},
      stateAdapter: authoringStateAdapter,
    },
  );
  return delivery.status === 'available' ? <ExpoAuthoringRouteScreen delivery={delivery} /> : null;
});
