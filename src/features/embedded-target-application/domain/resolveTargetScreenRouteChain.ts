import type { NavigatorNode } from '@ankhorage/contracts/navigator';

/***
 * Resolve the declared route names that show one target screen without inventing path values.
 *
 * A screen behind a dynamic path or a slot navigator, or without any route, has no chain.
 */
export function resolveTargetScreenRouteChain(
  navigator: NavigatorNode,
  screenId: string,
): readonly string[] | undefined {
  // A slot mounts only its initial route, so no other route can be opened.
  if (navigator.type === 'slot') return undefined;
  for (const route of navigator.routes) {
    if (/[:[]/u.test(route.path ?? route.name)) continue;
    if (route.navigator !== undefined) {
      const nested = resolveTargetScreenRouteChain(route.navigator, screenId);
      if (nested !== undefined) return [route.name, ...nested];
    } else if (route.screenId === screenId) {
      return [route.name];
    }
  }
  return undefined;
}
