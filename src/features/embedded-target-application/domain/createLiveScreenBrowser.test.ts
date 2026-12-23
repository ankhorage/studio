import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';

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
    .map(({ target }) => target);
}
