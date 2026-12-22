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

test('delivers canonical screen and node routes from their actual route parameters', () => {
  const screenConfiguration = createLiveAuthoringConfiguration(
    manifest,
    'project-1',
    'revision-1',
    {
      screenId: 'home',
    },
  );
  if (screenConfiguration === undefined)
    throw new Error('Expected the route screen configuration.');

  expect(screenConfiguration.routes.find(({ id }) => id === 'screens')).toEqual({
    availability: 'manifest-ready',
    id: 'screens',
    pathname: '/ankh/screens',
  });
  expect(screenConfiguration.routes.find(({ id }) => id === 'theme')).toEqual({
    availability: 'manifest-ready',
    id: 'theme',
    pathname: '/ankh/theme',
  });
  expect(screenConfiguration.routes.find(({ id }) => id === 'screen-detail')).toEqual({
    availability: 'manifest-ready',
    id: 'screen-detail',
    pathname: '/ankh/screens/:screenId',
  });

  const nodeConfiguration = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1', {
    nodeId: 'home-root',
  });
  if (nodeConfiguration === undefined) throw new Error('Expected the route node configuration.');
  expect(nodeConfiguration.routes.find(({ id }) => id === 'properties')).toEqual({
    availability: 'manifest-ready',
    id: 'properties',
    pathname: '/ankh/properties/:nodeId',
  });
  expect(nodeConfiguration.routes.find(({ id }) => id === 'bindings')).toEqual({
    availability: 'manifest-ready',
    id: 'bindings',
    pathname: '/ankh/bindings/:nodeId',
  });
  const uiNodeBinding = Object.values(nodeConfiguration.dataBindings).find(
    ({ componentId }) => componentId === 'ankh-ui-node/id:control',
  );
  if (uiNodeBinding === undefined) throw new Error('Expected the selected UiNode binding.');
  const value = uiNodeBinding.props?.value;
  if (value === undefined) throw new Error('Expected the selected UiNode state value.');
  expect(value.value).toEqual({
    kind: 'state',
    path: {
      kind: 'literal',
      value: [
        'workspace',
        'authoring',
        'project-1',
        'revision-1',
        'manifest',
        'screens',
        'home',
        'root',
        'id',
      ],
    },
  });
});

test('withholds authoring routes without an actual canonical screen or node context', () => {
  expect(createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1')).toBeUndefined();
});
