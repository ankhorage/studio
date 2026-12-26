import { expect, test } from 'bun:test';

import { selectAuthoringTab } from './selectAuthoringTab';

const state = {
  focus: 'screens',
  inspectorTab: 'theme',
  screenBrowserPresentation: 'vertical-list',
  screensTab: 'screens',
  sheetOpen: false,
} as const;

test('keeps the other panel on its own tab', () => {
  expect(selectAuthoringTab(state, 'media')).toEqual({
    ...state,
    focus: 'inspector',
    inspectorTab: 'media',
  });
  expect(selectAuthoringTab(state, 'api-admin')).toEqual({
    ...state,
    focus: 'inspector',
    inspectorTab: 'api-admin',
  });
  expect(selectAuthoringTab(state, 'screen-detail')).toEqual({
    ...state,
    screensTab: 'screen-detail',
  });
});
