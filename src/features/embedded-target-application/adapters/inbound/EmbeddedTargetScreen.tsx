import { RuntimeRendererConfigProvider, RuntimeScreen } from '@ankhorage/runtime';
import { RuntimeAuthoringOverlay } from '@ankhorage/zora';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useMemo } from 'react';

import type {
  EmbeddedTargetAuthoringState,
  EmbeddedTargetScope,
  EmbeddedTargetSelection,
} from '@/types/embeddedTargetApplication';

import { createTargetCapabilityExecutor } from '../../application/createTargetCapabilityExecutor';

/** The subset of the inner navigation object the target host relies on. */
interface TargetNavigation {
  getParent(): TargetNavigation | undefined;
  navigate(name: string, params?: object): void;
}

/*** Render one target screen with route parameters and navigation bound to the inner Navigator. */
export function EmbeddedTargetScreen({
  authoringState,
  onRenderedScreenChange,
  onSelectionChange,
  scope,
  screenId,
}: {
  readonly authoringState: EmbeddedTargetAuthoringState;
  readonly onRenderedScreenChange: (screenId: string) => void;
  readonly onSelectionChange: (selection: EmbeddedTargetSelection | undefined) => void;
  readonly scope: EmbeddedTargetScope;
  readonly screenId: string;
}) {
  const navigation = useNavigation<TargetNavigation>();
  const route = useRoute();
  const { manifest } = scope;
  const screen = Object.values(manifest.screens).find(({ id }) => id === screenId);
  const executeCapability = useMemo(
    () =>
      createTargetCapabilityExecutor({
        apiExecutor: scope.apiExecutor,
        navigation: {
          navigate: (chain, params) => {
            const [first, ...rest] = chain;
            resolveRootNavigation(navigation).navigate(first, createNestedParams(rest, params));
          },
        },
        navigator: manifest.navigator,
      }),
    [manifest.navigator, navigation, scope.apiExecutor],
  );
  const config = useMemo(
    () => ({
      ...scope.authoringOverlayConfig,
      bindingContext: {
        ...scope.isolation.bindingContext,
        route: { name: route.name, params: route.params ?? {} },
      },
      capabilityValues: scope.isolation.capabilityValues,
      executeCapability,
      mediaAssets: manifest.media?.assets,
      registry: scope.registry,
      resolveEventCapability: scope.resolveEventCapability,
      resultSlots: { ...scope.isolation.resultSlots, ...scope.resultSlots },
      writeResultSlot: scope.writeResultSlot,
    }),
    [executeCapability, manifest.media?.assets, route.name, route.params, scope],
  );

  useEffect(() => onRenderedScreenChange(screenId), [onRenderedScreenChange, screenId]);

  if (screen === undefined) {
    throw new Error(`Embedded target application is missing screen '${screenId}'.`);
  }

  return (
    <RuntimeAuthoringOverlay
      mode={authoringState.mode}
      onSelectionChange={(nodeId) =>
        onSelectionChange(nodeId === undefined ? undefined : { nodeId, screenId })
      }
      selectedComponentId={
        authoringState.selection?.screenId === screenId
          ? authoringState.selection.nodeId
          : undefined
      }
    >
      <RuntimeRendererConfigProvider value={config}>
        <RuntimeScreen manifest={manifest} registry={scope.registry} screen={screen} />
      </RuntimeRendererConfigProvider>
    </RuntimeAuthoringOverlay>
  );
}

/*** Find the outermost navigation object of the isolated target tree. */
function resolveRootNavigation(navigation: TargetNavigation): TargetNavigation {
  const parent = navigation.getParent();
  return parent === undefined ? navigation : resolveRootNavigation(parent);
}

/*** Nest leaf params under each remaining parent route as React Navigation expects. */
function createNestedParams(
  chain: readonly string[],
  params: Readonly<Record<string, unknown>>,
): object {
  if (chain.length === 0) return params;
  const [screen, ...rest] = chain;
  return { params: createNestedParams(rest, params), screen };
}
