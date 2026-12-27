import { expect, test } from 'bun:test';

import { resolveApiAdminPresentationLayout } from './resolveApiAdminPresentationLayout';

test('uses the width available to the presentation container', () => {
  expect(resolveApiAdminPresentationLayout(undefined)).toBe('narrow');
  expect(resolveApiAdminPresentationLayout(839)).toBe('narrow');
  expect(resolveApiAdminPresentationLayout(840)).toBe('wide');
});
