import { expect, test } from 'bun:test';

import type { SerializableValue, StateAdapter } from '@ankhorage/contracts';
import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';

import { MEDIA_DRAFT_MUTATION_CAPABILITY } from '../constants/authoringMutation';
import { createAuthoringMediaDraftPath } from '../domain/createAuthoringMediaDraftPath';

import { createAuthoringMediaDraftExecutor } from './createAuthoringMediaDraftExecutor';

const statePath = createAuthoringMediaDraftPath('project-1', 'revision-1');
const draft = { kind: 'image', name: '', url: '' };
const input = {
  draftPath: [...statePath],
  kind: 'set',
  path: ['url'],
  projectId: 'project-1',
  revisionId: 'revision-1',
  value: 'https://example.com/hero.png',
};

test('stores the Templates-applied media draft for the active project revision', async () => {
  const stateAdapter = createSeededAdapter();

  expect(await execute(stateAdapter, input)).toEqual({ data: null, ok: true });
  expect(stateAdapter.get<typeof draft>(statePath)).toEqual({
    data: { ...draft, url: 'https://example.com/hero.png' },
    ok: true,
  });
});

test('rejects another project, revision or draft path without changing the draft', async () => {
  const stateAdapter = createSeededAdapter();

  for (const stale of [
    { projectId: 'project-2' },
    { revisionId: 'revision-2' },
    { draftPath: [...createAuthoringMediaDraftPath('project-1', 'revision-2')] },
  ]) {
    expect(await execute(stateAdapter, { ...input, ...stale })).toMatchObject({ ok: false });
  }
  expect(stateAdapter.get<typeof draft>(statePath)).toEqual({ data: draft, ok: true });
});

test('reports the StateAdapter read and write failures', async () => {
  const error = { code: 'adapter-error', message: 'State is unavailable.' } as const;

  for (const failing of [
    { ...createSeededAdapter(), get: () => ({ error, ok: false }) as const },
    { ...createSeededAdapter(), set: () => ({ error, ok: false }) as const },
  ]) {
    expect(await execute(failing, input)).toEqual({
      diagnostics: [{ ...error, severity: 'error' }],
      ok: false,
    });
  }
});

/*** Provide a state adapter that already holds the empty media draft. */
function createSeededAdapter() {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  stateAdapter.set(statePath, draft);
  return stateAdapter;
}

/*** Invoke the media draft capability for the first project revision. */
function execute(stateAdapter: StateAdapter, request: Readonly<Record<string, SerializableValue>>) {
  return createAuthoringMediaDraftExecutor({
    projectId: 'project-1',
    revisionId: 'revision-1',
    stateAdapter,
  })({ capability: MEDIA_DRAFT_MUTATION_CAPABILITY, input: request });
}
