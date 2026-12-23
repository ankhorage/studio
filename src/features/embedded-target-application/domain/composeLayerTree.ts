import type {
  AnkhLayerTree,
  createAnkhAuthoringConfiguration,
} from '@ankhorage/templates/authoring';

/*** Append the published layer tree and its bindings to Templates' screen-detail screen. */
export function composeLayerTree<
  TConfiguration extends Pick<
    ReturnType<typeof createAnkhAuthoringConfiguration>,
    'dataBindings' | 'screens'
  >,
>(configuration: TConfiguration, layerTree: AnkhLayerTree): TConfiguration {
  const screen = configuration.screens['screen-detail'];
  if (screen === undefined) return configuration;
  return {
    ...configuration,
    dataBindings: { ...configuration.dataBindings, ...layerTree.bindings },
    screens: {
      ...configuration.screens,
      'screen-detail': { ...screen, children: [...(screen.children ?? []), layerTree.node] },
    },
  };
}
