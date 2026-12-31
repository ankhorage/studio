import type { UiNode } from '@ankhorage/contracts';
import type { createAnkhAuthoringConfiguration } from '@ankhorage/templates/authoring';

const FEEDBACK_ID = 'ankh-component-picker-feedback';

/*** Show Runtime's own failure message when Templates rejects a request of this screen. */
const FEEDBACK_BINDING = {
  componentId: FEEDBACK_ID,
  componentType: 'Text',
  props: {
    text: {
      value: {
        kind: 'fallback' as const,
        value: { capability: 'runtime.eventOperation' as const, path: 'errorMessage' },
        fallback: { kind: 'literal' as const, value: '' },
      },
    },
  },
};

/***
 * Append the failure message to one Templates screen. Runtime reports failures per rendered screen,
 * so each separately delivered screen needs its own.
 */
export function composeAuthoringFeedback<
  TConfiguration extends Pick<
    ReturnType<typeof createAnkhAuthoringConfiguration>,
    'dataBindings' | 'screens'
  >,
>(
  configuration: TConfiguration,
  routeId: 'master-detail' | 'properties' = 'properties',
): TConfiguration {
  const screen =
    routeId === 'properties'
      ? configuration.screens.properties
      : configuration.screens['master-detail'];
  if (screen === undefined) return configuration;
  const feedback: UiNode = { id: FEEDBACK_ID, type: 'Text' };
  return {
    ...configuration,
    dataBindings: { ...configuration.dataBindings, [FEEDBACK_ID]: FEEDBACK_BINDING },
    screens: {
      ...configuration.screens,
      [routeId]: { ...screen, children: [...(screen.children ?? []), feedback] },
    },
  };
}
