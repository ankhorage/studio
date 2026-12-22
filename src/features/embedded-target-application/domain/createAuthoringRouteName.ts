import type { AppNavigatorManifest, NavigatorNode } from '@ankhorage/contracts/navigator';

/***
 * Name the embedded Navigator registration of one authoring route without colliding with the target.
 *
 * The Templates route ID is the name unless the target application already uses it at any depth.
 * Only the registration name moves: screen identity and path stay canonical.
 */
export function createAuthoringRouteName(
  routeId: string,
  targetNavigator: AppNavigatorManifest,
): string {
  return findAvailableName(routeId, collectRouteNames(targetNavigator));
}

/*** Qualify the candidate until no target route claims it. */
function findAvailableName(candidate: string, takenNames: readonly string[]): string {
  return takenNames.includes(candidate)
    ? findAvailableName(`ankh:${candidate}`, takenNames)
    : candidate;
}

/*** Read every route name of the target navigator tree. */
function collectRouteNames(navigator: NavigatorNode): readonly string[] {
  return navigator.routes.flatMap((route) => [
    route.name,
    ...(route.navigator === undefined ? [] : collectRouteNames(route.navigator)),
  ]);
}
