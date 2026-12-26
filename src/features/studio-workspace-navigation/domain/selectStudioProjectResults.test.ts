import { expect, test } from 'bun:test';

import { selectStudioProjectResults } from './selectStudioProjectResults';

test('retains the restored project and its history without transient revision views', () => {
  const openProject = { id: 'demo', manifest: { draft: { revisionId: 'restored' } } };
  const projectHistory = { revisions: [] };

  expect(
    selectStudioProjectResults('demo', {
      openProject,
      previewRevision: { id: 'old' },
      projectHistory,
    }),
  ).toEqual({ openProject, projectHistory });
});

test('keeps the last retained project while a binding has cleared it', () => {
  expect(
    selectStudioProjectResults('demo', { openProject: undefined, projectHistory: {} }),
  ).toBeUndefined();
});

test('never retains a project other than the routed one', () => {
  expect(selectStudioProjectResults('demo', { openProject: { id: 'other' } })).toBeUndefined();
  expect(selectStudioProjectResults(undefined, { openProject: { id: 'demo' } })).toBeUndefined();
});
