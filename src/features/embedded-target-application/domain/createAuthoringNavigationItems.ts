import type { AppNavigatorManifest } from '@ankhorage/contracts/navigator';
import {
  type AnkhAuthoringRoute,
  listComponentRecipeDescriptors,
} from '@ankhorage/templates/authoring';

import type { EmbeddedTargetAuthoringNavigationItem } from '@/types/embeddedTargetApplication';

import { isEmbeddedTargetAuthoringRoute } from './isEmbeddedTargetAuthoringRoute';

/***
 * Project the registered authoring routes that can be opened directly from the current selection.
 *
 * Availability comes from Templates and identity from the embedded Navigator. The component recipe
 * route opens once per published recipe. A route that needs any other path value than these or the
 * selected node is reached from its own authoring surface instead.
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
    const route = navigator.routes.find((candidate) =>
      isEmbeddedTargetAuthoringRoute(candidate, [authoringRoute], targetNavigator),
    );
    if (route === undefined) return [];
    return createTargets(authoringRoute, selectedComponentId).map((target) => ({
      ...target,
      routeName: route.name,
    }));
  });
}

/*** Name every destination of one route whose path values the host can supply. */
function createTargets(
  { id, pathname }: AnkhAuthoringRoute,
  selectedComponentId: string | undefined,
): readonly Omit<EmbeddedTargetAuthoringNavigationItem, 'routeName'>[] {
  const parameterNames = pathname
    .split('/')
    .filter((segment) => segment.startsWith(':'))
    .map((segment) => segment.slice(1));
  if (parameterNames.length === 0) return [{ label: createLabel(id) }];
  if (parameterNames.every((name) => name === 'recipeName'))
    return listComponentRecipeDescriptors().map(({ recipeName }) => ({
      label: `${recipeName} recipe`,
      params: { recipeName },
    }));
  if (selectedComponentId === undefined || parameterNames.some((name) => name !== 'nodeId'))
    return [];
  return [{ label: createLabel(id), params: { nodeId: selectedComponentId } }];
}

/*** Read a route identity such as `theme-colors` as its visible control label. */
function createLabel(routeId: string): string {
  const words = routeId.replaceAll('-', ' ');
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}
