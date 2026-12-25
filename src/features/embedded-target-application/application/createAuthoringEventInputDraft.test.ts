import { expect, test } from 'bun:test';

import { type AppManifest, parseAppManifest, type SerializableValue } from '@ankhorage/contracts';
import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';

import manifest from '@/ankh.manifest';
import type { AuthoringDraft } from '@/types/authoringDraft';

import { DRAFT_MUTATION_CAPABILITY } from '../constants/authoringMutation';
import { createAuthoringDraftContext } from '../domain/createAuthoringDraftContext';
import { createAuthoringDraftPath } from '../domain/createAuthoringDraftPath';
import { createAuthoringDraftSeeds } from '../domain/createAuthoringDraftSeeds';
import { createLiveAuthoringConfiguration } from '../domain/createLiveAuthoringConfiguration';
import { reconcileAuthoringDraft } from '../domain/reconcileAuthoringDraft';

import { createAuthoringDraftExecutor } from './createAuthoringDraftExecutor';
import { createTemplateManifestMutationExecutor } from './createTemplateManifestMutationExecutor';

const projectId = 'studio-project';
const revisionId = 'revision-1';
const nodeId = 'create-project';
const eventName = 'press';

test('authors declared input fields and keeps them through submission and reload', async () => {
  const { read, set, screenId } = createHarness();

  expect(await set(['target', 'input'], {})).toMatchObject({ ok: true });
  expect(await set(['target', 'input', 'route'], { kind: 'literal', value: '' })).toMatchObject({
    ok: true,
  });
  expect(
    await set(['target', 'input', 'route', 'value'], '/projects', { draftInput: true }),
  ).toMatchObject({ ok: true });

  const binding = read();
  expect(binding).toEqual({
    target: {
      capability: 'navigator.navigate',
      input: { route: { kind: 'literal', value: '/projects' } },
    },
  });

  const updated: AppManifest[] = [];
  const submit = createTemplateManifestMutationExecutor({
    manifest,
    onManifestChange: (next) => updated.push(next),
    projectId,
    revisionId,
  });
  expect(
    await submit({
      capability: 'templates.manifest.binding.event.append',
      input: { binding: binding ?? null, eventName, nodeId, projectId, revisionId, screenId },
    }),
  ).toMatchObject({ ok: true });

  const reloaded = parseAppManifest(JSON.parse(JSON.stringify(updated[0])) as unknown);
  if (!reloaded.ok) throw new Error('Expected the submitted manifest to reload.');
  expect(reloaded.manifest.dataBindings?.['create-project']?.events?.press).toEqual([
    ...(manifest.dataBindings?.['create-project']?.events?.press ?? []),
    binding,
  ] as never);
});

test('keeps an existing input expression while editing another declared field', async () => {
  const expression = { kind: 'state', path: { kind: 'literal', value: ['workspace', 'route'] } };
  const { read, set } = createHarness({ route: expression });

  expect(await set(['target', 'input', 'route', 'path', 'value'], ['workspace', 'next'])).toEqual({
    data: null,
    ok: true,
  });
  expect(read()).toMatchObject({
    target: {
      input: {
        route: { kind: 'state', path: { kind: 'literal', value: ['workspace', 'next'] } },
      },
    },
  });
});

test('rejects an input field without a typed editor and leaves the draft unchanged', async () => {
  const { read, set } = createHarness({});
  const before = read();

  expect(await set(['target', 'input', 'params'], { kind: 'literal', value: 'x' })).toMatchObject({
    ok: false,
  });
  expect(read()).toBe(before);
});

/*** Seed one navigate event draft, optionally with an input map, as the Edit inspector holds it. */
function createHarness(input?: Readonly<Record<string, SerializableValue>>) {
  const resolution = resolveManifestUiNode(manifest, nodeId);
  if (resolution.status !== 'resolved') throw new Error('Expected the fixture node.');
  const { node, screenId } = resolution.resolved;
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const statePath = createAuthoringDraftPath(projectId, revisionId, screenId, nodeId);
  const seeded = reconcileAuthoringDraft(undefined, createAuthoringDraftSeeds(manifest, node));
  stateAdapter.set(statePath, {
    ...seeded,
    eventBindings: {
      [eventName]: {
        target: { capability: 'navigator.navigate', ...(input === undefined ? {} : { input }) },
      },
    },
  });
  const execute = createAuthoringDraftExecutor({
    manifest,
    node,
    projectId,
    revisionId,
    screenId,
    stateAdapter,
  });
  const readDraft = () => {
    const result = stateAdapter.get<AuthoringDraft>(statePath);
    return result.ok ? result.data : undefined;
  };
  const draftPath = [...statePath, 'eventBindings', eventName];

  return {
    read: () => readDraft()?.eventBindings.press,
    screenId,
    // A value edit is only sent once the projected inspector offers a control for that field.
    set: (path: string[], value: SerializableValue, options?: { readonly draftInput: true }) => {
      if (options?.draftInput) {
        const { dataBindings } = createLiveAuthoringConfiguration(
          manifest,
          projectId,
          revisionId,
          { nodeId, screenId },
          true,
          createAuthoringDraftContext(readDraft(), statePath),
        );
        expect(Object.keys(dataBindings).join()).toContain(`${eventName}/${path.join('/')}`);
      }
      return execute({
        capability: DRAFT_MUTATION_CAPABILITY,
        input: {
          draftPath,
          eventName,
          kind: 'set',
          nodeId,
          path,
          projectId,
          revisionId,
          screenId,
          value,
        },
      });
    },
  };
}
