import type { UiNode } from '@ankhorage/contracts';
import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';
import { createLiveAuthoringConfiguration } from '@/features/embedded-target-application/domain/createLiveAuthoringConfiguration';

import { composeScreenBrowser } from './composeScreenBrowser';

const screenDraft = {
  capability: 'studio.authoring.screen-draft.update' as const,
  statePath: ['workspace', 'authoring', 'project-1', 'revision-1', 'screenDraft'],
  value: { id: '', name: '', rootNodeId: '' },
};
const removal = {
  capability: 'templates.manifest.screen.remove' as const,
  projectId: 'project-1',
  revisionId: 'revision-1',
};
const screenIds = Object.keys(manifest.screens).sort((left, right) => left.localeCompare(right));

test('presents every registry entry as a card in both responsive presentations', () => {
  const nodes = flatten(compose().screen);

  expect(nodes.some(({ id }) => id === 'ankh-screen-registry')).toBe(false);
  for (const type of ['ContentRail', 'Carousel']) {
    const container = nodes.find((node) => node.type === type);
    expect(container?.children?.map((card) => card.children?.[0]?.props?.text)).toEqual(screenIds);
  }
  expect(nodes.find(({ id }) => id === 'ankh-screen-browser-desktop')?.props?.when).toEqual({
    base: false,
    md: true,
  });
  expect(nodes.find(({ id }) => id === 'ankh-screen-browser-mobile')?.props?.when).toEqual({
    base: true,
    md: false,
  });
});

test('retains the owner blank screen creation controls', () => {
  const before = createLiveAuthoringConfiguration(
    manifest,
    'project-1',
    'revision-1',
    {},
    true,
    undefined,
    undefined,
    screenDraft,
  ).screens.screens?.children?.filter(({ id }) => id !== 'ankh-screen-registry');
  const after = compose().screen.children;

  expect(before?.map(({ id }) => id)).toContain('ankh-screen-create');
  for (const node of before ?? []) expect(after).toContainEqual(node);
});

test('binds selection and removal to host capabilities with canonical identity', () => {
  const targets = readTargets(compose(removal).dataBindings);
  const [screenId] = screenIds;

  expect(targets).toContainEqual({
    capability: 'studio.authoring.screen.select',
    input: { screenId: { kind: 'literal', value: screenId } },
  });
  expect(targets).toContainEqual({
    capability: removal.capability,
    input: {
      projectId: { kind: 'literal', value: 'project-1' },
      revisionId: { kind: 'literal', value: 'revision-1' },
      screenId: { kind: 'literal', value: screenId },
    },
  });
});

test('offers no removal without host authority', () => {
  const { screen, dataBindings } = compose();

  expect(flatten(screen).some(({ props }) => props?.children === 'Remove')).toBe(false);
  expect(readTargets(dataBindings).map(({ capability }) => capability)).not.toContain(
    removal.capability,
  );
});

/*** Compose the live Templates screens route with or without host removal authority. */
function compose(hostRemoval?: typeof removal) {
  const configuration = createLiveAuthoringConfiguration(
    manifest,
    'project-1',
    'revision-1',
    {},
    true,
    undefined,
    undefined,
    screenDraft,
  );
  const composed = composeScreenBrowser(configuration, {
    screenRegistry: manifest.screens,
    ...(hostRemoval === undefined ? {} : { removal: hostRemoval }),
  });
  const screen = composed.screens.screens;
  if (screen === undefined) throw new Error('Expected the screens authoring screen.');
  return { dataBindings: composed.dataBindings, screen };
}

/*** List one node and every descendant. */
function flatten(node: UiNode): readonly UiNode[] {
  return [node, ...(node.children ?? []).flatMap(flatten)];
}

/*** Collect every event target of one binding registry. */
function readTargets(dataBindings: ReturnType<typeof compose>['dataBindings']) {
  return Object.values(dataBindings)
    .flatMap((binding) => Object.values(binding.events ?? {}).flat())
    .map(({ target }) => target);
}
