import type { NavigatorNode } from '@ankhorage/contracts/navigator';

/*** List every Stack of the manifest navigator by the route names leading to it from the root. */
export function listStackNavigatorPaths(
  navigator: NavigatorNode,
  path: readonly string[] = [],
): readonly (readonly string[])[] {
  return [
    ...(navigator.type === 'stack' ? [path] : []),
    ...navigator.routes.flatMap((route) =>
      route.navigator === undefined
        ? []
        : listStackNavigatorPaths(route.navigator, [...path, route.name]),
    ),
  ];
}
