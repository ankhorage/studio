import { expect, test } from 'bun:test';

import { openAuthoringRoute } from './openAuthoringRoute';

function createNavigation(ready: boolean) {
  const calls: unknown[][] = [];
  return {
    calls,
    navigation: {
      isReady: () => ready,
      navigate: (...args: unknown[]) => {
        calls.push(args);
      },
    },
  };
}

test('opens the registered route name with its canonical parameters', () => {
  const { calls, navigation } = createNavigation(true);

  openAuthoringRoute(navigation, {
    label: 'Properties',
    params: { nodeId: 'home-root' },
    routeName: 'ankh:properties',
  });
  openAuthoringRoute(navigation, { label: 'Media', routeName: 'media' });

  expect(calls).toEqual([
    ['ankh:properties', { nodeId: 'home-root' }],
    ['media', undefined],
  ]);
});

test('does not navigate before the embedded Navigator is mounted', () => {
  const { calls, navigation } = createNavigation(false);

  openAuthoringRoute(navigation, { label: 'Media', routeName: 'media' });

  expect(calls).toEqual([]);
});
