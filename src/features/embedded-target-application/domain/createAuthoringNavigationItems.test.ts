import type { AppManifest } from '@ankhorage/contracts';
import { expect, test } from 'bun:test';

import { createAuthoringNavigationItems } from './createAuthoringNavigationItems';
import { createEmbeddedTargetNavigator } from './createEmbeddedTargetNavigator';
import { createLiveAuthoringConfiguration } from './createLiveAuthoringConfiguration';

const manifest = {
  activeThemeId: 'default',
  infra: {
    environments: {
      local: { deployment: { compute: { provider: 'local' }, runtime: { provider: 'minikube' } } },
    },
    modules: {},
  },
  metadata: {
    category: 'developer_tools',
    name: 'Project',
    slug: 'project',
    themeId: 'default',
    version: '1.0.0',
  },
  navigator: { routes: [{ name: 'home', screenId: 'home' }], type: 'stack' },
  screens: { home: { id: 'home', name: 'Home', root: { id: 'home-root', type: 'Screen' } } },
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  themes: {
    default: {
      dark: { harmony: 'analogous', primaryColor: '#000000' },
      id: 'default',
      light: { harmony: 'analogous', primaryColor: '#ffffff' },
      name: 'Default',
      tokens: { spacing: { page: 16 } },
    },
  },
} satisfies AppManifest;

function createItems(
  target: AppManifest,
  selectedComponentId?: string,
  mode: 'edit' | 'preview' = 'edit',
) {
  const configuration = createLiveAuthoringConfiguration(target, 'project-1', 'revision-1', {
    nodeId: selectedComponentId,
  });
  return createAuthoringNavigationItems(
    createEmbeddedTargetNavigator(target, configuration, mode),
    target.navigator,
    configuration.routes,
    selectedComponentId,
  );
}

test('offers only the directly reachable routes that Templates reports as available', () => {
  expect(createItems(manifest)).toEqual([
    { label: 'Screens', routeName: 'screens' },
    { label: 'Media', routeName: 'media' },
    { label: 'Theme', routeName: 'theme' },
    { label: 'Theme colors', routeName: 'theme-colors' },
    { label: 'Theme spacing', routeName: 'theme-spacing' },
    ...['Button', 'Card', 'Heading', 'Link', 'RadioGroup', 'Text'].map((recipeName) => ({
      label: `${recipeName} recipe`,
      params: { recipeName },
      routeName: 'theme-component',
    })),
  ]);
});

test('offers properties and bindings with the selected canonical node', () => {
  expect(createItems(manifest, 'home-root').slice(-2)).toEqual([
    { label: 'Properties', params: { nodeId: 'home-root' }, routeName: 'properties' },
    { label: 'Bindings', params: { nodeId: 'home-root' }, routeName: 'bindings' },
  ]);
});

test('withholds node routes when the selection is not a canonical node', () => {
  expect(createItems(manifest, 'missing').map(({ routeName }) => routeName)).not.toContain(
    'properties',
  );
});

test('offers nothing when the target navigator can only mount its initial route', () => {
  const slot = { ...manifest, navigator: { ...manifest.navigator, type: 'slot' as const } };

  expect(createItems(slot)).toEqual([]);
});

test('offers nothing in Preview', () => {
  expect(createItems(manifest, 'home-root', 'preview')).toEqual([]);
});

test('opens a parameterized route under its registered name when the target uses the route ID', () => {
  const navigator = { routes: [{ name: 'properties', screenId: 'home' }], type: 'tabs' as const };

  expect(createItems({ ...manifest, navigator }, 'home-root')).toContainEqual({
    label: 'Properties',
    params: { nodeId: 'home-root' },
    routeName: 'ankh:properties',
  });
});
