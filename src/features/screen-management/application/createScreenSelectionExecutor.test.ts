import { expect, test } from 'bun:test';

import { createScreenSelectionExecutor } from './createScreenSelectionExecutor';

const screenRegistry = {
  home: { id: 'home', name: 'Home', root: { id: 'home-root', type: 'Screen' } },
};

test('selects only a registered canonical screen identity without Edit authority', async () => {
  const selected: string[] = [];
  const execute = createScreenSelectionExecutor({
    baseExecutor: undefined,
    onSelectScreen: (screenId) => selected.push(screenId),
    screenRegistry,
  });
  const select = (screenId: string) =>
    execute({ capability: 'studio.authoring.screen.select', input: { screenId } });

  expect((await select('home')).ok).toBe(true);
  expect((await select('missing')).ok).toBe(false);
  expect((await execute({ capability: 'templates.manifest.screen.remove' })).ok).toBe(false);
  expect(selected).toEqual(['home']);
});
