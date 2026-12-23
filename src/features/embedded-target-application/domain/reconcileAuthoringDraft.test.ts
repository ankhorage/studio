import { expect, test } from 'bun:test';

import { reconcileAuthoringDraft } from './reconcileAuthoringDraft';

const seeds = { eventBindings: {}, propBindings: {}, properties: { children: 'Saved' } };

test('keeps an edited draft until its manifest source changes', () => {
  const initial = reconcileAuthoringDraft(undefined, seeds);
  const edited = { ...initial, properties: { children: 'Typed' } };

  expect(reconcileAuthoringDraft(edited, seeds)).toBe(edited);
  expect(
    reconcileAuthoringDraft(edited, { ...seeds, properties: { children: 'Inline' } }).properties,
  ).toEqual({ children: 'Inline' });
});
