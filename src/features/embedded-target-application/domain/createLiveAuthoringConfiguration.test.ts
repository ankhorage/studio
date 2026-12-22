import type { AppManifest } from '@ankhorage/contracts';
import { expect, test } from 'bun:test';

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
    },
  },
} satisfies AppManifest;

test('retains only the currently deliverable static authoring routes', () => {
  const configuration = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1');

  expect(configuration.routes.find(({ id }) => id === 'screens')).toEqual({
    availability: 'manifest-ready',
    id: 'screens',
    pathname: '/ankh/screens',
  });
  expect(configuration.routes.find(({ id }) => id === 'theme')).toEqual({
    availability: 'manifest-ready',
    id: 'theme',
    pathname: '/ankh/theme',
  });
  expect(configuration.routes.find(({ id }) => id === 'screen-detail')).toEqual({
    availability: 'unavailable',
    id: 'screen-detail',
    pathname: '/ankh/screens/:screenId',
    reason:
      'Parameterized authoring route delivery is unavailable until Expo Runtime aligns Templates and Navigator pathnames.',
  });
});
