import type { UiNode } from '@ankhorage/contracts';
import type {
  AnkhComponentPicker,
  createAnkhAuthoringConfiguration,
} from '@ankhorage/templates/authoring';

const FEEDBACK_ID = 'ankh-component-picker-feedback';

/*** Show Runtime's own failure message when Templates rejects an insertion. */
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

/*** Append the published picker and its bindings to Templates' properties screen of the selection. */
export function composeComponentPicker<
  TConfiguration extends Pick<
    ReturnType<typeof createAnkhAuthoringConfiguration>,
    'dataBindings' | 'screens'
  >,
>(configuration: TConfiguration, picker: AnkhComponentPicker): TConfiguration {
  const screen = configuration.screens.properties;
  if (screen === undefined) return configuration;
  const feedback: UiNode = { id: FEEDBACK_ID, type: 'Text' };
  return {
    ...configuration,
    dataBindings: {
      ...configuration.dataBindings,
      ...picker.bindings,
      [FEEDBACK_ID]: FEEDBACK_BINDING,
    },
    screens: {
      ...configuration.screens,
      properties: { ...screen, children: [...(screen.children ?? []), feedback, picker.node] },
    },
  };
}
