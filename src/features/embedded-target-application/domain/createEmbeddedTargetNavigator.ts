import type { AppManifest, AppNavigatorManifest } from '@ankhorage/contracts';
import { resolveExpoRouterRoute } from '@ankhorage/navigator';
import type { RuntimeAuthoringMode } from '@ankhorage/runtime';
import type { AnkhAuthoringRoute } from '@ankhorage/templates/authoring';

import { createAuthoringRouteName } from './createAuthoringRouteName';
import { createAuthoringRouteParameters } from './createAuthoringRouteParameters';

/*** Register available authoring routes and the parameterized screen-detail and component recipe routes in the embedded target navigator, in Edit mode only. */
export function createEmbeddedTargetNavigator(
  manifest: AppManifest,
  authoringConfiguration: { readonly routes: readonly AnkhAuthoringRoute[] } | undefined,
  mode: RuntimeAuthoringMode,
): AppNavigatorManifest {
  if (mode !== 'edit' || authoringConfiguration === undefined) return manifest.navigator;
  const routes = authoringConfiguration.routes.flatMap((route) =>
    route.availability === 'manifest-ready' ||
    // Availability of a recipe route is only known once a recipe name is selected.
    route.id === 'theme-component' ||
    (route.id === 'screen-detail' && Object.keys(manifest.screens).length > 0)
      ? [createNavigatorRoute(route.id, route.pathname, manifest.navigator)]
      : [],
  );
  return { ...manifest.navigator, routes: [...manifest.navigator.routes, ...routes] };
}

/*** Resolve a Templates route through Navigator so embedded navigation preserves its canonical path parameters. */
function createNavigatorRoute(id: string, pathname: string, targetNavigator: AppNavigatorManifest) {
  const resolved = resolveExpoRouterRoute({
    id,
    parameters: createAuthoringRouteParameters(id),
    pathname,
  });
  const name = createAuthoringRouteName(id, targetNavigator);
  return {
    expoRouterPath: resolved.expoRouterPath,
    // A qualified name must not surface as the header or tab title.
    ...(name === id ? {} : { label: id }),
    name,
    path: resolved.pathname,
    screenId: id,
  };
}
