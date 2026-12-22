import { expect, test } from 'bun:test';

import { createScreenManagementModel } from './createScreenManagementModel';

test('projects screen cards by canonical identity without creating owner ordering semantics', () => {
  const model = createScreenManagementModel({
    settings: {
      id: 'settings',
      name: 'Settings',
      root: { id: 'settings-root', type: 'Screen' },
      title: 'Preferences',
    },
    home: { id: 'home', name: 'Home', root: { id: 'home-root', type: 'Screen' } },
  });

  expect(model).toEqual({
    cards: [
      { id: 'home', name: 'Home' },
      { id: 'settings', name: 'Settings', title: 'Preferences' },
    ],
    ordering: 'unordered-registry',
  });
});
