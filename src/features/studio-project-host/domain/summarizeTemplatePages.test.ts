import { expect, test } from 'bun:test';

import { summarizeTemplatePages } from './summarizeTemplatePages';

test('lists declared screens by title, falling back to the screen name', () => {
  const root = { id: 'root', type: 'Screen' };

  expect(
    summarizeTemplatePages({
      screens: {
        home: { id: 'home', name: 'Home', title: 'Overview', root },
        plan: { id: 'plan', name: 'Plan', root },
      },
    }),
  ).toEqual([
    { id: 'home', title: 'Overview' },
    { id: 'plan', title: 'Plan' },
  ]);
});
