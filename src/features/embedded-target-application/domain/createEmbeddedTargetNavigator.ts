import type { AppManifest, AppNavigatorManifest } from '@ankhorage/contracts';
import { resolveExpoRouterRoute } from '@ankhorage/navigator';
import type { AnkhAuthoringRoute } from '@ankhorage/templates/authoring';

/*** Register available authoring routes and the registry-backed parameterized screen-detail route in the embedded target navigator. */
export function createEmbeddedTargetNavigator(
  manifest: AppManifest,
  authoringConfiguration: { readonly routes: readonly AnkhAuthoringRoute[] } | undefined,
): AppNavigatorManifest {
  if (authoringConfiguration === undefined) return manifest.navigator;
  const routes = authoringConfiguration.routes.flatMap((route) =>
    route.availability === 'manifest-ready' ||
    (route.id === 'screen-detail' && Object.keys(manifest.screens).length > 0)
      ? [createNavigatorRoute(route.id, route.pathname)]
      : [],
  );
  return { ...manifest.navigator, routes: [...manifest.navigator.routes, ...routes] };
}

/*** Resolve a Templates route through Navigator so embedded navigation preserves its canonical path parameters. */
function createNavigatorRoute(id: string, pathname: string) {
  const resolved = resolveExpoRouterRoute({
    id,
    parameters:
      id === 'screen-detail'
        ? [{ location: 'path', name: 'screenId' }]
        : id === 'properties' || id === 'bindings'
          ? [{ location: 'path', name: 'nodeId' }]
          : [],
    pathname,
  });
  return {
    expoRouterPath: resolved.expoRouterPath,
    name: id,
    path: resolved.pathname,
    screenId: id,
  };
}
