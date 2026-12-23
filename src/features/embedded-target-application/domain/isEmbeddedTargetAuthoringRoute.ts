import type { RouteDefinition } from '@ankhorage/contracts';
import type { AppNavigatorManifest } from '@ankhorage/contracts/navigator';
import { resolveExpoRouterRoute } from '@ankhorage/navigator';
import type { AnkhAuthoringRoute } from '@ankhorage/templates/authoring';

import { createAuthoringRouteName } from './createAuthoringRouteName';
import { createAuthoringRouteParameters } from './createAuthoringRouteParameters';

/*** Recognize a registered authoring route by its complete Navigator identity rather than a target screen ID. */
export function isEmbeddedTargetAuthoringRoute(
  route: RouteDefinition,
  authoringRoutes: readonly AnkhAuthoringRoute[],
  targetNavigator: AppNavigatorManifest,
): boolean {
  return authoringRoutes.some((authoringRoute) => {
    if (
      authoringRoute.availability !== 'manifest-ready' &&
      authoringRoute.id !== 'screen-detail' &&
      authoringRoute.id !== 'theme-component'
    )
      return false;
    const resolvedRoute = resolveExpoRouterRoute({
      id: authoringRoute.id,
      parameters: createAuthoringRouteParameters(authoringRoute.id),
      pathname: authoringRoute.pathname,
    });
    return (
      route.name === createAuthoringRouteName(resolvedRoute.id, targetNavigator) &&
      route.path === resolvedRoute.pathname &&
      route.screenId === resolvedRoute.id
    );
  });
}
