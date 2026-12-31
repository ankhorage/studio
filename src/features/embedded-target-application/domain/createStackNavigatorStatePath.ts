import type { NavigatorNode } from '@ankhorage/contracts/navigator';

/***
 * Address the Stack reached by following route names from the root navigator as its manifest value
 * path, so Runtime state reads it through route positions rather than names.
 */
export function createStackNavigatorStatePath(
  navigator: NavigatorNode,
  navigatorPath: readonly string[],
): readonly string[] {
  const [routeName, ...rest] = navigatorPath;
  if (navigatorPath.length === 0) return ['navigator'];
  const index = navigator.routes.findIndex(({ name }) => name === routeName);
  const nested = navigator.routes.find(({ name }) => name === routeName)?.navigator;
  if (nested === undefined) return ['navigator'];
  const [, ...path] = createStackNavigatorStatePath(nested, rest);
  return ['navigator', 'routes', String(index), 'navigator', ...path];
}
