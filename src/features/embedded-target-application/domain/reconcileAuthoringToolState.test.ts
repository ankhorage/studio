import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';
import type { EmbeddedTargetAuthoringToolState } from '@/types/embeddedTargetApplication';

import { reconcileAuthoringToolState } from './reconcileAuthoringToolState';

const tools: EmbeddedTargetAuthoringToolState = {
  focus: 'inspector',
  inspectorTab: 'media',
  screenBrowserPresentation: 'card-pile',
  screenId: 'studio-workspace',
  screensTab: 'screen-detail',
  sheetOpen: true,
};

test('keeps the whole tool state while the selected screen still exists', () => {
  expect(reconcileAuthoringToolState(tools, manifest)).toBe(tools);
});

test('drops only a selected screen that the saved revision no longer declares', () => {
  expect(reconcileAuthoringToolState({ ...tools, screenId: 'removed' }, manifest)).toEqual({
    ...tools,
    screenId: undefined,
    screensTab: 'screens',
  });
});
