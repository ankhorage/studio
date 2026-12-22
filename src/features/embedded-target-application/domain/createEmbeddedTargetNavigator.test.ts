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
  navigator: { routes: [{ name: 'home', screenId: 'home' }], type: 'stack' },
  screens: { home: { id: 'home', name: 'Home', root: { id: 'home-root', type: 'Screen' } } },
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

test('registers screen detail from the canonical screen registry before a screen is selected', () => {
  const configuration = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1');
  const navigator = createEmbeddedTargetNavigator(manifest, configuration, 'edit');

  expect(navigator.routes.find(({ name }) => name === 'screen-detail')).toEqual({
    expoRouterPath: 'ankh/screens/[screenId]',
    name: 'screen-detail',
    path: '/ankh/screens/[screenId]',
    screenId: 'screen-detail',
  });
});

test('registers no authoring route outside Edit mode', () => {
  const configuration = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1');

  expect(createEmbeddedTargetNavigator(manifest, configuration, 'preview')).toBe(
    manifest.navigator,
  );
});

test('keeps canonical identity when target routes already use authoring route names', () => {
  const target = {
    ...manifest,
    navigator: {
      routes: [
        { name: 'media', screenId: 'home' },
        { name: 'ankh:media', screenId: 'home' },
        {
          name: 'settings',
          navigator: { routes: [{ name: 'screen-detail', screenId: 'home' }], type: 'stack' },
        },
      ],
      type: 'tabs',
    },
  } satisfies AppManifest;
  const configuration = createLiveAuthoringConfiguration(target, 'project-1', 'revision-1');
  const { routes } = createEmbeddedTargetNavigator(target, configuration, 'edit');
  const names = routes.map(({ name }) => name);

  expect(new Set(names).size).toBe(names.length);
  expect(routes.find(({ name }) => name === 'ankh:ankh:media')).toMatchObject({
    label: 'media',
    path: '/ankh/media',
    screenId: 'media',
  });
  expect(routes.find(({ name }) => name === 'ankh:screen-detail')).toMatchObject({
    path: '/ankh/screens/[screenId]',
    screenId: 'screen-detail',
  });
  expect(
    routes
      .filter((route) =>
        isEmbeddedTargetAuthoringRoute(route, configuration.routes, target.navigator),
      )
      .map(({ screenId }) => screenId),
  ).toContain('media');
  expect(
    isEmbeddedTargetAuthoringRoute(
      { name: 'media', path: '/ankh/media', screenId: 'media' },
      configuration.routes,
      target.navigator,
    ),
  ).toBe(false);
});
