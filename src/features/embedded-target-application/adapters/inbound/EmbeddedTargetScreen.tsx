import {
  createRuntimeAuthoringOverlayConfig,
  RuntimeRendererConfigProvider,
  RuntimeScreen,
} from '@ankhorage/runtime';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useMemo } from 'react';

import type {
  EmbeddedTargetNavigation,
  EmbeddedTargetScope,
} from '@/types/embeddedTargetApplication';

import { createTargetCapabilityExecutor } from '../../application/createTargetCapabilityExecutor';
import { resolveInlineContentSlot } from '../../domain/resolveInlineContentSlot';
import { resolveRootNavigation } from '../../utils/resolveRootNavigation';
import { createInlineEditingNodePropsResolver } from './createInlineEditingNodePropsResolver';

/*** Render one target screen with route parameters and navigation bound to the inner Navigator. */
export function EmbeddedTargetScreen({
  scope,
  screenId,
}: {
  readonly scope: EmbeddedTargetScope;
  readonly screenId: string;
}) {
  const navigation = useNavigation<EmbeddedTargetNavigation>();
  const route = useRoute();
  const { manifest } = scope;
  const screen = Object.values(manifest.screens).find(({ id }) => id === screenId);
  const executeCapability = useMemo(
    () =>
      createTargetCapabilityExecutor({
        apiExecutor: scope.apiExecutor,
        authoringExecutor: scope.authoringExecutor,
        navigation: {
          navigate: (chain, params) => {
            const [first, ...rest] = chain;
            resolveRootNavigation(navigation).navigate(first, createNestedParams(rest, params));
          },
        },
        navigator: scope.navigator,
      }),
    [navigation, scope.apiExecutor, scope.authoringExecutor, scope.navigator],
  );
  const { authoringOverlayAdapter, inlineEditing } = scope;
  const authoringOverlayConfig = useMemo(
    () =>
      createRuntimeAuthoringOverlayConfig({
        ...authoringOverlayAdapter,
        // Pressing the already selected node enters inline editing when its content is authorable.
        hitTest: (args) => {
          const hit = authoringOverlayAdapter.hitTest?.(args) ?? false;
          const target = { nodeId: args.componentId, screenId };
          if (
            hit &&
            args.componentId === inlineEditing.selectedComponentId &&
            resolveInlineContentSlot(manifest, target) !== undefined
          ) {
            inlineEditing.onBegin(target);
          }
          return hit;
        },
      }),
    [authoringOverlayAdapter, inlineEditing, manifest, screenId],
  );
  const resolveNodeProps = useMemo(
    () => createInlineEditingNodePropsResolver(manifest, screenId, inlineEditing),
    [inlineEditing, manifest, screenId],
  );
  const config = useMemo(
    () => ({
      ...authoringOverlayConfig,
      bindingContext: {
        ...scope.isolation.bindingContext,
        route: { name: route.name, params: route.params ?? {} },
      },
      capabilityValues: scope.isolation.capabilityValues,
      executeCapability,
      mediaAssets: manifest.media?.assets,
      registry: scope.registry,
      resolveEventCapability: scope.resolveEventCapability,
      resolveNodeProps,
      resultSlots: { ...scope.isolation.resultSlots, ...scope.resultSlots },
      writeResultSlot: scope.writeResultSlot,
    }),
    [
      authoringOverlayConfig,
      executeCapability,
      manifest.media?.assets,
      resolveNodeProps,
      route.name,
      route.params,
      scope,
    ],
  );

  if (screen === undefined) {
    throw new Error(`Embedded target application is missing screen '${screenId}'.`);
  }

  return (
    <RuntimeRendererConfigProvider value={config}>
      <RuntimeScreen manifest={manifest} registry={scope.registry} screen={screen} />
    </RuntimeRendererConfigProvider>
  );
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
