import type { NavigatorNode } from '@ankhorage/contracts/navigator';

/*** Resolve the root-to-leaf route names whose canonical URL matches one target navigation request. */
export function resolveTargetRouteChain(
  navigator: NavigatorNode,
  path: string,
): readonly string[] | undefined {
  for (const route of navigator.routes) {
    if (route.navigator !== undefined) {
      const nested = resolveTargetRouteChain(route.navigator, path);
      if (nested !== undefined) return [route.name, ...nested];
    } else if (route.screenId !== undefined && (route.path ?? `/${route.name}`) === path) {
      return [route.name];
    }
  }
  return undefined;
}
