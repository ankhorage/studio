import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';

import { THEME_MUTATION_CAPABILITY } from '../constants/themeMutation';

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
      tokens: {
        radii: { card: 8 },
        shadows: { card: 4 },
        spacing: { page: 16 },
        typography: { sizes: { body: 16 } },
      },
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
  const value = uiNodeBinding.props?.text;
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

test('uses published Structure arrangements for the selected authoring surfaces', () => {
  const configuration = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1', {
    nodeId: 'home-root',
    screenId: 'home',
  });

  expect(configuration.screens.properties?.children?.[1]).toMatchObject({
    id: 'ankh-ui-node',
    type: 'View',
  });
  expect(configuration.screens.bindings?.children?.[1]).toMatchObject({
    id: 'ankh-component-data-binding-registry',
    type: 'Grid',
  });
  expect(configuration.screens.theme.children?.[1]).toMatchObject({
    id: 'ankh-theme-config',
    type: 'View',
  });
});

test('delivers independent screen registry and theme surfaces without a selected screen or node', () => {
  const configuration = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1');
  expect(route(configuration, 'screens')).toEqual({
    availability: 'manifest-ready',
    id: 'screens',
    pathname: '/ankh/screens',
  });
  expect(route(configuration, 'theme')).toEqual({
    availability: 'manifest-ready',
    id: 'theme',
    pathname: '/ankh/theme',
  });
  expect(route(configuration, 'theme-colors')).toEqual({
    availability: 'manifest-ready',
    id: 'theme-colors',
    pathname: '/ankh/theme/colors',
  });
  expect(route(configuration, 'theme-typography')?.availability).toBe('manifest-ready');
  expect(route(configuration, 'theme-spacing')?.availability).toBe('manifest-ready');
  expect(route(configuration, 'theme-radii')?.availability).toBe('manifest-ready');
  expect(route(configuration, 'theme-shadows')?.availability).toBe('manifest-ready');
  expect(route(configuration, 'screen-detail')?.availability).toBe('unavailable');
  expect(route(configuration, 'properties')?.availability).toBe('unavailable');
  expect(route(configuration, 'bindings')?.availability).toBe('unavailable');
  expect(route(configuration, 'theme-component')?.availability).toBe('unavailable');
  expect(route(configuration, 'theme-pattern')?.availability).toBe('unavailable');
});

test('leaves an invalid parameterized screen detail explicitly unavailable', () => {
  const configuration = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1', {
    screenId: 'missing-screen',
  });

  expect(route(configuration, 'screen-detail')).toEqual({
    availability: 'unavailable',
    id: 'screen-detail',
    pathname: '/ankh/screens/:screenId',
    reason:
      'The owner has not supplied selected screen metadata and screen requirements with Runtime state paths.',
  });
});

test('retains absent optional theme sections as unavailable owner states', () => {
  const { tokens: _tokens, ...themeWithoutTokens } = manifest.themes.default;
  const configuration = createLiveAuthoringConfiguration(
    { ...manifest, themes: { default: themeWithoutTokens } },
    'project-1',
    'revision-1',
  );
  expect(route(configuration, 'theme-typography')?.availability).toBe('unavailable');
  expect(route(configuration, 'theme-spacing')?.availability).toBe('unavailable');
  expect(route(configuration, 'theme-radii')?.availability).toBe('unavailable');
  expect(route(configuration, 'theme-shadows')?.availability).toBe('unavailable');
});

test('emits Theme mutations with the project revision only under edit authority', () => {
  const readOnly = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1');
  expect(themeMutationInputs(readOnly)).toEqual([]);

  const editable = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1', {}, true);
  const inputs = themeMutationInputs(editable);
  for (const input of inputs) {
    expect(input).toMatchObject({
      projectId: { kind: 'literal', value: 'project-1' },
      revisionId: { kind: 'literal', value: 'revision-1' },
      themeId: { kind: 'literal', value: 'default' },
    });
  }
  const pathPrefixes = new Set(inputs.map((input) => JSON.stringify(input.pathPrefix)));
  for (const value of [
    [],
    ['light'],
    ['dark'],
    ['tokens', 'typography'],
    ['tokens', 'spacing'],
    ['tokens', 'radii'],
    ['tokens', 'shadows'],
  ]) {
    expect(pathPrefixes).toContain(JSON.stringify({ kind: 'literal', value }));
  }
});

test('projects the route-selected component recipe under Edit authority only', () => {
  const target = { recipeName: 'Button' };
  const readOnly = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1', target);
  expect(themeMutationInputs(readOnly)).toEqual([]);

  const editable = createLiveAuthoringConfiguration(
    manifest,
    'project-1',
    'revision-1',
    target,
    true,
  );
  expect(route(editable, 'theme-component')?.availability).toBe('manifest-ready');
  expect(editable.screens['theme-component']).toBeDefined();
  expect(themeMutationInputs(editable).map(({ pathPrefix }) => pathPrefix)).toContainEqual({
    kind: 'literal',
    value: ['recipes', 'components', 'Button'],
  });
  expect(route(editable, 'theme-pattern')?.availability).toBe('unavailable');
});

test('keeps unset Card token fields inherited and offers references once overridden', () => {
  const compilable = { harmony: 'analogous', primaryColor: '#2563eb' } as const;
  const cardScreen = (card?: Readonly<Record<string, string>>) => {
    const theme = {
      ...manifest.themes.default,
      dark: compilable,
      light: compilable,
      ...(card === undefined ? {} : { recipes: { components: { Card: card } } }),
    };
    const configuration = createLiveAuthoringConfiguration(
      { ...manifest, themes: { default: theme } },
      'project-1',
      'revision-1',
      { recipeName: 'Card' },
      true,
    );
    expect(route(configuration, 'theme-component')?.availability).toBe('manifest-ready');
    return JSON.stringify(configuration.screens['theme-component']);
  };

  const inherited = cardScreen();
  expect(inherited).toContain('Padding: Not set');
  expect(inherited).toContain('Corner radius: Not set');

  const overridden = cardScreen({ padding: 'page', radius: 'card' });
  expect(overridden).toContain('"page"');
  expect(overridden).toContain('"card"');
  expect(overridden).not.toContain('is not a token of this theme');

  expect(cardScreen({ radius: 'retired' })).toContain('is not a token of this theme');
});

test('projects recipes of an uncompilable theme with token fields read-only and explained', () => {
  for (const primaryColor of ['#ffff00', '#ffffff', '#000000']) {
    const mode = { harmony: 'analogous', primaryColor } as const;
    const theme = {
      ...manifest.themes.default,
      dark: mode,
      light: mode,
      recipes: { components: { Card: { radius: 'retired' } } },
    };
    const project = (recipeName: string) =>
      createLiveAuthoringConfiguration(
        { ...manifest, themes: { default: theme } },
        'project-1',
        'revision-1',
        { recipeName },
        true,
      );

    const card = project('Card');
    expect(route(card, 'theme-component')?.availability).toBe('manifest-ready');
    const cardScreen = JSON.stringify(card.screens['theme-component']);
    expect(cardScreen).toContain('Token options are unavailable');

    const button = project('Button');
    expect(route(button, 'theme-component')?.availability).toBe('manifest-ready');
    expect(themeMutationInputs(button).map(({ pathPrefix }) => pathPrefix)).toContainEqual({
      kind: 'literal',
      value: ['recipes', 'components', 'Button'],
    });
  }
});

/*** Collect the inputs of every emitted event that targets Studio's Theme mutation capability. */
function themeMutationInputs(configuration: ReturnType<typeof createLiveAuthoringConfiguration>) {
  return Object.values(configuration.dataBindings)
    .flatMap((binding) => Object.values(binding.events ?? {}).flat())
    .flatMap(({ target }) =>
      'capability' in target && target.capability === THEME_MUTATION_CAPABILITY
        ? [target.input ?? {}]
        : [],
    );
}

function route(
  configuration: NonNullable<ReturnType<typeof createLiveAuthoringConfiguration>>,
  id: string,
) {
  return configuration.routes.find((route) => route.id === id);
}
