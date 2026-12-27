import { expect, test } from 'bun:test';

import { resolveAuthoringWorkspacePresentation } from './resolveAuthoringWorkspacePresentation';

test('gives API and admin information a contextual desktop workspace', () => {
  expect(resolveAuthoringWorkspacePresentation('split', 'api-admin')).toBe('contextual');
});

test('keeps ordinary authoring inspectors in their existing split workspace', () => {
  expect(resolveAuthoringWorkspacePresentation('split', 'properties')).toBe('split');
});

test('keeps API and admin in the supported mobile sheet', () => {
  expect(resolveAuthoringWorkspacePresentation('sheet', 'api-admin')).toBe('sheet');
});
