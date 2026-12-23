import type { ScreenRegistry } from '@ankhorage/contracts';
import { expect, test } from 'bun:test';

import { createScreen } from './createScreen';

const screens: ScreenRegistry = {
  home: {
    id: 'home',
    name: 'Home',
    root: {
      id: 'home-root',
      type: 'Screen',
      slots: { actions: [{ id: 'home-action', type: 'Button' }] },
    },
  },
};
const input = { id: 'settings', name: 'Settings', rootNodeId: 'settings-root' };

test('adds a blank screen without mutating the source or other manifest content', () => {
  const manifest = { screens, navigator: { routes: [] } };
  const result = createScreen(manifest, input);

  if (!result.ok) throw new Error(result.reason);
  expect(result.manifest.screens.settings).toMatchObject({
    id: 'settings',
    name: 'Settings',
    root: { id: 'settings-root', type: 'Screen' },
  });
  expect(result.manifest.screens.settings.root.children).toBeUndefined();
  expect(result.manifest.screens.home).toBe(screens.home);
  expect(result.manifest.navigator).toBe(manifest.navigator);
  expect(Object.keys(screens)).toEqual(['home']);
});

test.each([
  [{ id: 'home' }, 'existing-screen-id'],
  [{ rootNodeId: 'home-root' }, 'existing-node-id'],
  [{ rootNodeId: 'home-action' }, 'existing-node-id'],
  [{ id: ' settings' }, 'invalid-screen-id'],
  [{ id: 'prototype' }, 'invalid-screen-id'],
  [{ name: '  ' }, 'invalid-screen-name'],
  [{ rootNodeId: '' }, 'invalid-node-id'],
] as const)('rejects %j as %s', (override, reason) => {
  expect(createScreen({ screens }, { ...input, ...override })).toEqual({ ok: false, reason });
});
