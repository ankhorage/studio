import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';
import { readBindingInvocation } from '@/utils/readBindingInvocation';

import { SCREEN_MUTATION_CAPABILITIES } from '../constants/screenMutation';

import { createLiveAuthoringConfiguration } from './createLiveAuthoringConfiguration';

const screenId = 'studio-workspace';

test('emits screen-detail mutations with canonical identity only under edit authority', () => {
  expect(screenMutationInputs(false)).toEqual([]);

  const inputs = screenMutationInputs(true);
  const expected = [
    { capability: SCREEN_MUTATION_CAPABILITIES.screenMetadata, pathPrefix: [] },
    { capability: SCREEN_MUTATION_CAPABILITIES.screenRequirements, pathPrefix: ['requires'] },
  ];
  for (const { capability, pathPrefix } of expected) {
    const emitted = inputs.filter((entry) => entry.capability === capability);
    expect(emitted.length).toBeGreaterThan(0);
    for (const { input } of emitted) {
      expect(input).toMatchObject({
        pathPrefix: { kind: 'literal', value: pathPrefix },
        projectId: { kind: 'literal', value: 'project-1' },
        revisionId: { kind: 'literal', value: 'revision-1' },
        screenId: { kind: 'literal', value: screenId },
      });
    }
  }
});

/*** Collect the emitted events that target Studio's screen-detail mutation capabilities. */
function screenMutationInputs(hasEditAuthority: boolean) {
  const capabilities: readonly string[] = Object.values(SCREEN_MUTATION_CAPABILITIES);
  const { dataBindings } = createLiveAuthoringConfiguration(
    manifest,
    'project-1',
    'revision-1',
    { screenId },
    hasEditAuthority,
  );
  return Object.values(dataBindings)
    .flatMap((binding) => Object.values(binding.events ?? {}).flat())
    .map(({ target }) => readBindingInvocation(target))
    .flatMap((invocation) =>
      invocation && capabilities.includes(invocation.capability)
        ? [{ capability: invocation.capability, input: invocation.input }]
        : [],
    );
}
