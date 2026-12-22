import type { AppNavigatorManifest } from '@ankhorage/contracts/navigator';
import type { AnkhAuthoringRoute } from '@ankhorage/templates/authoring';

import type { EmbeddedTargetAuthoringNavigationItem } from '@/types/embeddedTargetApplication';

import { isEmbeddedTargetAuthoringRoute } from './isEmbeddedTargetAuthoringRoute';

/***
 * Project the registered authoring routes that can be opened directly from the current selection.
 *
 * Availability comes from Templates and identity from the embedded Navigator. A route that needs a
 * path value other than the selected node is reached from its own authoring surface instead.
 */
export function createAuthoringNavigationItems(
  navigator: AppNavigatorManifest,
  targetNavigator: AppNavigatorManifest,
  authoringRoutes: readonly AnkhAuthoringRoute[],
  selectedComponentId: string | undefined,
): readonly EmbeddedTargetAuthoringNavigationItem[] {
  // A slot mounts only its initial route, so no other route can be opened.
  if (navigator.type === 'slot') return [];
  return authoringRoutes.flatMap((authoringRoute) => {
    const parameterNames = authoringRoute.pathname
      .split('/')
      .filter((segment) => segment.startsWith(':'))
      .map((segment) => segment.slice(1));
    const needsNode = parameterNames.length > 0;
    if (parameterNames.some((name) => name !== 'nodeId')) return [];
    if (needsNode && selectedComponentId === undefined) return [];
    const route = navigator.routes.find((candidate) =>
      isEmbeddedTargetAuthoringRoute(candidate, [authoringRoute], targetNavigator),
    );
    if (route === undefined) return [];
    return [
      {
        label: createLabel(authoringRoute.id),
        ...(needsNode ? { params: { nodeId: selectedComponentId } } : {}),
        routeName: route.name,
      },
    ];
  });
}

/*** Read a route identity such as `theme-colors` as its visible control label. */
function createLabel(routeId: string): string {
  const words = routeId.replaceAll('-', ' ');
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}
