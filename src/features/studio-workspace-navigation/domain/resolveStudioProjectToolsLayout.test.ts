import { expect, test } from 'bun:test';

import { resolveStudioProjectToolsLayout } from './resolveStudioProjectToolsLayout';

test('keeps project tools in the mobile sheet below the desktop breakpoint', () => {
  expect(resolveStudioProjectToolsLayout(767)).toBe('sheet');
});

test('uses a narrow side surface on compact desktop windows', () => {
  expect(resolveStudioProjectToolsLayout(768)).toBe('side');
});

test('gives revision, materialization, and updater tools a wide desktop context', () => {
  expect(resolveStudioProjectToolsLayout(1024)).toBe('contextual');
});
