import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';

import { createAuthoringSurfaces } from './createAuthoringSurfaces';
import { createLiveAuthoringConfiguration } from './createLiveAuthoringConfiguration';

const screen = Object.values(manifest.screens).at(0);

test('offers the screen browser, theme, recipes and media without any selection', () => {
  const surfaces = read({});
  const tabs = surfaces.map(({ tab }) => tab);

  expect(tabs).toContain('screens');
  expect(tabs).toContain('media');
  expect(surfaces.map(({ routeId }) => routeId)).toContain('theme-component');
  for (const tab of ['screen-detail', 'properties', 'bindings'] as const) {
    expect(tabs).not.toContain(tab);
  }
});

test('passes only the declared route values of the current selection', () => {
  if (screen === undefined) throw new Error('Expected a screen.');
  const surfaces = read({ screenId: screen.id, selectedComponentId: screen.root.id });

  expect(surfaces.find(({ routeId }) => routeId === 'screen-detail')?.params).toEqual({
    screenId: screen.id,
  });
  expect(surfaces.find(({ routeId }) => routeId === 'properties')?.params).toEqual({
    nodeId: screen.root.id,
  });
  expect(surfaces.find(({ routeId }) => routeId === 'bindings')?.params).toEqual({
    nodeId: screen.root.id,
  });
});

test('never offers the unpublished pattern recipe route', () => {
  expect(read({}).map(({ routeId }) => routeId)).not.toContain('theme-pattern');
});

/*** Project the surfaces of the live configuration for one selection. */
function read(selection: { screenId?: string; selectedComponentId?: string }) {
  const { routes } = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1', {
    nodeId: selection.selectedComponentId,
  });
  return createAuthoringSurfaces(routes, selection);
}
