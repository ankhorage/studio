/*** Declare each Templates path parameter exactly once through Navigator's published route contract. */
export function createAuthoringRouteParameters(routeId: string) {
  return routeId === 'screen-detail'
    ? [{ location: 'path' as const, name: 'screenId' }]
    : routeId === 'theme-component'
      ? [{ location: 'path' as const, name: 'recipeName' }]
      : routeId === 'properties' || routeId === 'bindings'
        ? [{ location: 'path' as const, name: 'nodeId' }]
        : [];
}
