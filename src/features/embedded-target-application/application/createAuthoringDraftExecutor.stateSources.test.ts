import { expect, test } from 'bun:test';

import type { AppManifest } from '@ankhorage/contracts';
import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';

import manifest from '@/ankh.manifest';

import { DRAFT_MUTATION_CAPABILITY } from '../constants/authoringMutation';
import { createAuthoringDraftPath } from '../domain/createAuthoringDraftPath';
import { createAuthoringDraftSeeds } from '../domain/createAuthoringDraftSeeds';
import { reconcileAuthoringDraft } from '../domain/reconcileAuthoringDraft';

import { createAuthoringDraftExecutor } from './createAuthoringDraftExecutor';

const projectId = 'studio-project';
const revisionId = 'revision-1';
const nodeId = 'create-project';

/*** The fixture manifest with one written state path and a literal binding on the edited node. */
const written: AppManifest = {
  ...manifest,
  dataBindings: {
    [nodeId]: {
      componentId: nodeId,
      events: {
        press: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: { kind: 'literal', value: 'user.name' },
                value: { kind: 'literal', value: 'Ada' },
              },
            },
          },
        ],
      },
      props: { children: { value: { kind: 'literal', value: 'Start' } } },
    },
  },
};

test('binds a prop to a written state path and to no other one', async () => {
  const resolution = resolveManifestUiNode(written, nodeId);
  if (resolution.status !== 'resolved') throw new Error('Expected the fixture node.');
  const { node, screenId } = resolution.resolved;
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const statePath = createAuthoringDraftPath(projectId, revisionId, screenId, nodeId);
  stateAdapter.set(
    statePath,
    reconcileAuthoringDraft(undefined, createAuthoringDraftSeeds(written, node)),
  );
  const execute = createAuthoringDraftExecutor({
    manifest: written,
    node,
    projectId,
    revisionId,
    screenId,
    stateAdapter,
  });
  const draftPath = [...statePath, 'propBindings', 'children'];
  const readState = (path: string) =>
    execute({
      capability: DRAFT_MUTATION_CAPABILITY,
      input: {
        draftPath,
        kind: 'set',
        nodeId,
        path: ['value'],
        projectId,
        propName: 'children',
        revisionId,
        screenId,
        value: { kind: 'state', path: { kind: 'literal', value: path } },
      },
    });

  expect(await readState('user.unknown')).toMatchObject({ ok: false });
  expect(await readState('user.name')).toEqual({ data: null, ok: true });
  expect(stateAdapter.get(draftPath)).toEqual({
    data: { value: { kind: 'state', path: { kind: 'literal', value: 'user.name' } } },
    ok: true,
  });
});
