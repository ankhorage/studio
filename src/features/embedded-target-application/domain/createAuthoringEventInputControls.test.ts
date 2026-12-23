import type {
  AppManifest,
  BindingExpression,
  SerializableValue,
  UiNode,
} from '@ankhorage/contracts';
import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';
import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';
import type { AuthoringDraft } from '@/types/authoringDraft';

import { createAuthoringDraftExecutor } from '../application/createAuthoringDraftExecutor';
import { DRAFT_MUTATION_CAPABILITY } from '../constants/authoringMutation';
import { createAuthoringDraftContext } from './createAuthoringDraftContext';
import { createAuthoringDraftPath } from './createAuthoringDraftPath';
import { createAuthoringDraftSeeds } from './createAuthoringDraftSeeds';
import { createAuthoringEventInputControls } from './createAuthoringEventInputControls';
import { createLiveAuthoringConfiguration } from './createLiveAuthoringConfiguration';
import { reconcileAuthoringDraft } from './reconcileAuthoringDraft';

const projectId = 'studio-project';
const revisionId = 'revision-1';
const nodeId = 'create-project';

test('projects declared fields with required labels and no invented values', () => {
  const { compose } = createHarness('navigator.navigate');
  const { bindings, nodes } = compose();
  const texts = readTexts(nodes);

  expect(texts).toContain('press inputs: navigator.navigate');
  expect(texts).toContain('route (required): Not set');
  expect(texts).toContain('params: no editor is available for object values.');
  expect(readEvents(bindings).map(({ input }) => input?.value)).toEqual([
    { kind: 'literal', value: { kind: 'literal', value: '' } },
  ]);
});

test('applies every projected mutation through the published draft mutation', async () => {
  const { compose, execute, read } = createHarness('navigator.navigate');
  const [add] = readEvents(compose().bindings);

  expect(await execute(add.input, ['target', 'input', 'route'])).toEqual({ data: null, ok: true });
  expect(read()?.target).toEqual({
    capability: 'navigator.navigate',
    input: { route: { kind: 'literal', value: '' } },
  });

  const edited = compose();
  const paths = readEvents(edited.bindings).map(({ input }) => input?.path);
  expect(paths).toContainEqual({ kind: 'literal', value: ['target', 'input', 'route', 'value'] });
  expect(paths).not.toContainEqual({ kind: 'literal', value: ['target', 'input'] });
});

test('keeps an existing expression and offers no literal editor over it', () => {
  const route = { kind: 'state' as const, path: { kind: 'literal' as const, value: ['next'] } };
  const { compose, read } = createHarness('navigator.navigate', { route });
  const { bindings, nodes } = compose();

  expect(readTexts(nodes)).toContain('route (required): the existing state expression is kept.');
  expect(bindings).toEqual({});
  expect(read()?.target.input).toEqual({ route });
});

test('takes the fields from the selected capability', () => {
  const texts = readTexts(createHarness('state.delete').compose().nodes);

  expect(texts).toContain('path (required): no editor is available for unknown values.');
  expect(texts.some((text) => text.startsWith('route'))).toBe(false);
});

test('adds the controls to the bindings screen only under Edit authority', () => {
  const { context, screenId } = createHarness('navigator.navigate');
  const configure = (hasEditAuthority: boolean) =>
    createLiveAuthoringConfiguration(
      manifest,
      projectId,
      revisionId,
      { nodeId, screenId },
      hasEditAuthority,
      context(),
    ).screens.bindings;

  expect(JSON.stringify(configure(true))).toContain('press inputs: navigator.navigate');
  expect(JSON.stringify(configure(false))).not.toContain('press inputs');
});

/*** Seed one press draft targeting `capability` in a memory state adapter. */
function createHarness(capability: string, input?: Record<string, SerializableValue>) {
  const resolution = resolveManifestUiNode(manifest, nodeId);
  if (resolution.status !== 'resolved') throw new Error('Expected the fixture node.');
  const { node, screenId } = resolution.resolved;
  const appManifest: AppManifest = manifest;
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const statePath = createAuthoringDraftPath(projectId, revisionId, screenId, nodeId);
  const draft = reconcileAuthoringDraft(undefined, createAuthoringDraftSeeds(manifest, node));
  stateAdapter.set(statePath, {
    ...draft,
    eventBindings: {
      press: { target: { capability, ...(input === undefined ? {} : { input }) } },
    },
  });
  const executor = createAuthoringDraftExecutor({
    manifest: appManifest,
    node,
    projectId,
    revisionId,
    screenId,
    stateAdapter,
  });
  const stored = () => {
    const result = stateAdapter.get<AuthoringDraft>(statePath);
    return result.ok ? result.data : undefined;
  };
  const context = () => createAuthoringDraftContext(stored(), statePath);
  return {
    compose: () => {
      const current = context();
      if (current === undefined) throw new Error('Expected a seeded draft.');
      return createAuthoringEventInputControls({
        draft: current,
        manifest: appManifest,
        node,
        projectId,
        revisionId,
        screenId,
      });
    },
    context,
    /*** Resolve one projected event's literal context as Runtime would before dispatch. */
    execute: (event: ProjectedInput | undefined, path: readonly string[]) =>
      executor({
        capability: DRAFT_MUTATION_CAPABILITY,
        input: {
          ...Object.fromEntries(
            Object.entries(event ?? {}).map(([name, expression]) => [
              name,
              'kind' in expression && expression.kind === 'literal' ? expression.value : null,
            ]),
          ),
          path: [...path],
        },
      }),
    read: () => context()?.eventBindings?.press,
    screenId,
  };
}

/*** List every text line of the composed nodes. */
function readTexts(nodes: readonly UiNode[]): readonly string[] {
  return nodes.flatMap((node) => [
    ...(typeof node.props?.text === 'string' ? [node.props.text] : []),
    ...readTexts(node.children ?? []),
  ]);
}

/*** List the mutation invocations of the projected controls. */
function readEvents(bindings: ReturnType<typeof createAuthoringEventInputControls>['bindings']) {
  return Object.values(bindings).flatMap(({ events }) =>
    Object.values(events ?? {}).flatMap((actions) => actions.map(({ target }) => target)),
  );
}

type ProjectedInput = Readonly<Record<string, BindingExpression>>;
