import type { UiNode } from '@ankhorage/contracts';
import type {
  AnkhComponentPicker,
  createAnkhAuthoringConfiguration,
} from '@ankhorage/templates/authoring';

import { composeAuthoringFeedback } from './composeAuthoringFeedback';

/***
 * Make the published picker and its bindings the only content of the properties screen. The picker
 * is delivered apart from the property form, so form drafts do not re-render the component catalog.
 */
export function composeComponentPicker<
  TConfiguration extends Pick<
    ReturnType<typeof createAnkhAuthoringConfiguration>,
    'dataBindings' | 'screens'
  >,
>(configuration: TConfiguration, picker: AnkhComponentPicker): TConfiguration {
  const screen = configuration.screens.properties;
  if (screen === undefined) return configuration;
  const view: UiNode = {
    children: [],
    id: screen.id,
    props: { gap: 'm', px: 'm' },
    type: 'View',
  };
  const composed = composeAuthoringFeedback({
    ...configuration,
    screens: { ...configuration.screens, properties: view },
  });
  const children = composed.screens.properties.children ?? [];
  return {
    ...composed,
    dataBindings: { ...composed.dataBindings, ...picker.bindings },
    screens: { ...composed.screens, properties: { ...view, children: [...children, picker.node] } },
  };
}
