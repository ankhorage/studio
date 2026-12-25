import { expect, test } from 'bun:test';

import { resolveAuthoringPanelLayout } from './resolveAuthoringPanelLayout';

test('shows no tools before the shared area is measured', () => {
  expect(resolveAuthoringPanelLayout(undefined)).toBeUndefined();
});

test('moves the tools from a sheet to one and then two panels as the area widens', () => {
  expect([390, 599, 600, 799, 800, 1400].map(resolveAuthoringPanelLayout)).toEqual([
    'sheet',
    'sheet',
    'side',
    'side',
    'split',
    'split',
  ]);
});
