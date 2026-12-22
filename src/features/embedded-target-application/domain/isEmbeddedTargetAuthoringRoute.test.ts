import type { AppManifest } from '@ankhorage/contracts';
import { expect, test } from 'bun:test';

import { createEmbeddedTargetNavigator } from './createEmbeddedTargetNavigator';
import { createLiveAuthoringConfiguration } from './createLiveAuthoringConfiguration';
import { isEmbeddedTargetAuthoringRoute } from './isEmbeddedTargetAuthoringRoute';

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
  navigator: {
    routes: [{ name: 'target-detail', path: '/target/detail', screenId: 'screen-detail' }],
    type: 'stack',
  },
  screens: {
    'screen-detail': {
      id: 'screen-detail',
      name: 'Target detail',
      root: { id: 'detail-root', type: 'Screen' },
    },
  },
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  themes: {
    default: {
      dark: { harmony: 'analogous', primaryColor: '#000000' },
      id: 'default',
      light: { harmony: 'analogous', primaryColor: '#ffffff' },
      name: 'Default',
      tokens: {
        radii: { card: 8 },
        shadows: { card: 4 },
        spacing: { page: 16 },
        typography: { sizes: { body: 16 } },
      },
    },
  },
} satisfies AppManifest;

test('distinguishes the parameterized authoring screen-detail route from a target screen with the same ID', () => {
  const configuration = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1');
  const navigator = createEmbeddedTargetNavigator(manifest, configuration, 'edit');
  const targetRoute = navigator.routes.find(({ name }) => name === 'target-detail');
  const authoringRoute = navigator.routes.find(
    ({ name, path }) => name === 'screen-detail' && path === '/ankh/screens/[screenId]',
  );

  if (targetRoute === undefined || authoringRoute === undefined)
    throw new Error('Expected both the target and authoring detail routes.');

  expect(
    isEmbeddedTargetAuthoringRoute(targetRoute, configuration.routes, manifest.navigator),
  ).toBe(false);
  expect(
    isEmbeddedTargetAuthoringRoute(authoringRoute, configuration.routes, manifest.navigator),
  ).toBe(true);
});
