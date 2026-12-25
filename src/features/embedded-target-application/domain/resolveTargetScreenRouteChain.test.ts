import { expect, test } from 'bun:test';

import type { NavigatorNode } from '@ankhorage/contracts/navigator';

import { resolveTargetScreenRouteChain } from './resolveTargetScreenRouteChain';

const navigator: NavigatorNode = {
  type: 'stack',
  routes: [
    { name: 'home', screenId: 'home' },
    { name: 'item', path: '/item/[id]', screenId: 'item' },
    { name: ':slug', screenId: 'article' },
    {
      name: 'account',
      navigator: { type: 'tabs', routes: [{ name: 'profile', screenId: 'profile' }] },
    },
  ],
};

test('names the declared route chain of a screen', () => {
  expect(resolveTargetScreenRouteChain(navigator, 'home')).toEqual(['home']);
  expect(resolveTargetScreenRouteChain(navigator, 'profile')).toEqual(['account', 'profile']);
});

test('invents no path values and no routes', () => {
  for (const screenId of ['item', 'article', 'unrouted']) {
    expect(resolveTargetScreenRouteChain(navigator, screenId)).toBeUndefined();
  }
  expect(resolveTargetScreenRouteChain({ ...navigator, type: 'slot' }, 'home')).toBeUndefined();
});
