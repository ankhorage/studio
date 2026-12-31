import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';
import { readBindingInvocation } from '@/utils/readBindingInvocation';

import { createLiveAuthoringConfiguration } from './createLiveAuthoringConfiguration';

const [screenId] = Object.keys(manifest.screens).sort((left, right) => left.localeCompare(right));
const selection = {
  capability: 'studio.authoring.screen.select' as const,
  input: { screenId: { kind: 'literal' as const, value: screenId } },
};

test('offers screen selection without Edit authority and no removal', () => {
  const targets = readTargets(false);

  expect(targets).toContainEqual(selection);
  expect(targets.map(({ capability }) => capability)).not.toContain(
    'templates.manifest.screen.remove',
  );
});

test('offers screen removal scoped to the project revision under Edit authority', () => {
  const targets = readTargets(true);

  expect(targets).toContainEqual(selection);
  expect(targets).toContainEqual({
    capability: 'templates.manifest.screen.remove' as const,
    input: {
      projectId: { kind: 'literal' as const, value: 'project-1' },
      revisionId: { kind: 'literal' as const, value: 'revision-1' },
      screenId: { kind: 'literal' as const, value: screenId },
    },
  });
});

test('lists screens vertically by default on compact and from md', () => {
  const { dataBindings, screens } = createLiveAuthoringConfiguration(
    manifest,
    'project-1',
    'revision-1',
    {},
    true,
  );
  const screenIds = Object.keys(manifest.screens).sort((left, right) => left.localeCompare(right));
  const [, desktop, mobile] = screens.screens?.children?.[1]?.children ?? [];
  const screensRoute = JSON.stringify(screens.screens);

  expect(desktop.props?.when).toEqual({ base: false, md: true });
  expect(desktop.children?.map(({ id }) => id)).toEqual(['ankh-screen-list']);
  expect(desktop.children?.[0]?.children?.map(({ id }) => id)).toEqual(
    screenIds.map((id) => `ankh-screen-card-desktop-${id}`),
  );
  expect(screensRoute).not.toContain('ContentRail');
  expect(mobile.props?.when).toEqual({ base: true, md: false });
  expect(mobile.children?.[1]?.id).toBe('ankh-screen-list-mobile');
  expect(screensRoute).not.toContain('Carousel');
  for (const surface of ['desktop', 'mobile']) {
    for (const operation of ['select', 'remove']) {
      expect(dataBindings).toHaveProperty([`ankh-screen-${operation}-${surface}-${screenId}`]);
    }
  }
});

test('offers the released Card Pile without changing the registry or actions', () => {
  const vertical = createLiveAuthoringConfiguration(manifest, 'project-1', 'revision-1', {}, true);
  const cardPile = createLiveAuthoringConfiguration(
    manifest,
    'project-1',
    'revision-1',
    {},
    true,
    undefined,
    undefined,
    undefined,
    {},
    'card-pile',
  );
  const [, desktop, mobile] = cardPile.screens.screens?.children?.[1]?.children ?? [];

  expect(desktop.children?.[0]?.id).toBe('ankh-screen-card-pile-frame');
  expect(JSON.stringify(desktop)).toContain('"presentation":"card-pile"');
  expect(mobile.children?.[1]?.children?.[0]?.id).toBe('ankh-screen-card-pile-mobile');
  expect(JSON.stringify(mobile)).toContain('"presentation":"card-pile"');
  expect(cardPile.dataBindings).toEqual(vertical.dataBindings);
});

/*** Collect every event target the live configuration binds. */
function readTargets(hasEditAuthority: boolean) {
  const { dataBindings } = createLiveAuthoringConfiguration(
    manifest,
    'project-1',
    'revision-1',
    {},
    hasEditAuthority,
  );
  return Object.values(dataBindings)
    .flatMap((binding) => Object.values(binding.events ?? {}).flat())
    .flatMap(({ target }) => readBindingInvocation(target) ?? []);
}
