import {
  type AnkhAuthoringRoute,
  listComponentRecipeDescriptors,
} from '@ankhorage/templates/authoring';

import type {
  EmbeddedTargetAuthoringSurface,
  EmbeddedTargetAuthoringTab,
} from '@/types/embeddedTargetApplication';

const ROUTE_TABS: Readonly<Partial<Record<string, EmbeddedTargetAuthoringTab>>> = {
  bindings: 'bindings',
  'master-detail': 'navigation',
  media: 'media',
  properties: 'properties',
  'screen-detail': 'screen-detail',
  screens: 'screens',
  theme: 'theme',
  'theme-colors': 'theme',
  'theme-component': 'theme',
  'theme-radii': 'theme',
  'theme-shadows': 'theme',
  'theme-spacing': 'theme',
  'theme-typography': 'theme',
};

/***
 * Project the published authoring routes that Studio can present with the values it already holds.
 *
 * Availability comes from Templates. The component recipe route is offered once per published recipe
 * and the master-detail route once per manifest Stack, screen detail needs a selected screen, and
 * node routes need the current canvas selection.
 */
export function createAuthoringSurfaces(
  routes: readonly AnkhAuthoringRoute[],
  {
    screenId,
    selectedComponentId,
    stackPaths = [],
  }: {
    readonly screenId?: string;
    readonly selectedComponentId?: string;
    readonly stackPaths?: readonly (readonly string[])[];
  },
): readonly EmbeddedTargetAuthoringSurface[] {
  return routes.flatMap((route): readonly EmbeddedTargetAuthoringSurface[] => {
    const tab = ROUTE_TABS[route.id];
    if (tab === undefined) return [];
    // Availability of a recipe route is only known once a recipe name is selected.
    if (route.id === 'theme-component')
      return listComponentRecipeDescriptors().map(({ recipeName }) => ({
        label: `${recipeName} recipe`,
        params: { recipeName },
        routeId: route.id,
        tab,
      }));
    // Whether a Stack can hold a relationship is only known once that Stack is selected.
    if (route.id === 'master-detail')
      return stackPaths.map((navigatorPath) => ({
        label: `${navigatorPath.length === 0 ? 'Root' : navigatorPath.join(' / ')} stack`,
        navigatorPath,
        params: {},
        routeId: route.id,
        tab,
      }));
    const surface = { label: createLabel(route.id), routeId: route.id, tab };
    if (route.id === 'screen-detail')
      return screenId === undefined ? [] : [{ ...surface, params: { screenId } }];
    if (route.availability !== 'manifest-ready') return [];
    if (tab === 'properties' || tab === 'bindings')
      return selectedComponentId === undefined
        ? []
        : [{ ...surface, params: { nodeId: selectedComponentId } }];
    return [{ ...surface, params: {} }];
  });
}

/*** Read a route identity such as `theme-colors` as its visible control label. */
function createLabel(routeId: string): string {
  const words = routeId.replaceAll('-', ' ');
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}
