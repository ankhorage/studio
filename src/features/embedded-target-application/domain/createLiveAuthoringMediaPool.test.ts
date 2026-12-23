import type { AppManifest, UiNode } from '@ankhorage/contracts';
import { expect, test } from 'bun:test';

import { createAuthoringMediaDraftContext } from './createAuthoringMediaDraftContext';
import { createAuthoringMediaDraftPath } from './createAuthoringMediaDraftPath';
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
  screens: {
    home: {
      id: 'home',
      name: 'Home',
      root: {
        id: 'home-root',
        type: 'Screen',
        children: [{ id: 'hero', type: 'Image', props: { source: { mediaId: 'hero' } } }],
      },
    },
  },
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

const manifestWithMedia = {
  ...manifest,
  media: {
    assets: {
      hero: {
        id: 'hero',
        kind: 'image',
        name: 'Hero',
        source: { kind: 'bundled', path: 'assets/hero.png' },
      },
    },
  },
} satisfies AppManifest;

const manifestWithUnusedMedia = {
  ...manifest,
  media: {
    assets: {
      ...manifestWithMedia.media.assets,
      unused: {
        id: 'unused',
        kind: 'image',
        name: 'Unused',
        source: { kind: 'url', url: 'https://example.com/unused.png' },
      },
    },
  },
} satisfies AppManifest;

test('delivers the media inventory, references and usage of the active manifest on /ankh/media', () => {
  const configuration = createLiveAuthoringConfiguration(
    manifestWithMedia,
    'project-1',
    'revision-1',
  );

  expect(findNode(configuration.screens.media, 'ankh-media-inventory').props?.rows).toEqual([
    {
      id: 'hero',
      identity: 'Hero (hero)',
      kind: 'image',
      reference: 'mediaId: hero',
      source: 'Bundled: assets/hero.png',
      usages: 'home:hero.source',
    },
  ]);
  // Only URL-backed assets have a resolvable address; a bundled path must not become one.
  expect(findNode(configuration.screens.media, 'ankh-media-explorer').props?.items).toEqual([
    { id: 'hero', kind: 'image', name: 'Hero (hero)' },
  ]);

  const navigator = createEmbeddedTargetNavigator(manifestWithMedia, configuration, 'edit');
  const mediaRoute = navigator.routes.find(({ name }) => name === 'media');
  if (mediaRoute === undefined) throw new Error('Expected the authoring media route.');
  expect(mediaRoute.path).toBe('/ankh/media');
  expect(
    isEmbeddedTargetAuthoringRoute(mediaRoute, configuration.routes, manifestWithMedia.navigator),
  ).toBe(true);
});

test('delivers the Templates empty states for a manifest without media', () => {
  const configuration = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1');

  expect(findNode(configuration.screens.media, 'ankh-media-inventory').props?.rows).toEqual([]);
  expect(findNode(configuration.screens.media, 'ankh-media-explorer').props?.emptyText).toBe(
    'The manifest media registry is empty.',
  );
});

test('offers media registration and unused removal under Edit authority without a selection', () => {
  const mediaDraft = createAuthoringMediaDraftContext(
    { kind: 'image', name: '', url: '' },
    createAuthoringMediaDraftPath('project-1', 'revision-1'),
  );
  const configure = (hasEditAuthority: boolean) =>
    createLiveAuthoringConfiguration(
      manifestWithUnusedMedia,
      'project-1',
      'revision-1',
      {},
      hasEditAuthority,
      undefined,
      mediaDraft,
    );

  expect(
    configure(true).authoringInputs.filter(({ operation }) => operation.startsWith('media')),
  ).toEqual([
    { availability: 'available', operation: 'mediaUrlRegister' },
    { availability: 'available', name: 'unused', operation: 'mediaRemove' },
  ]);
  expect(configure(false).manifestMutationCapabilities).toEqual([]);
});

function findNode(screen: UiNode | undefined, id: string): UiNode {
  const node = screen?.children?.find((child) => child.id === id);
  if (node === undefined) throw new Error(`Expected the Media Pool node '${id}'.`);
  return node;
}
