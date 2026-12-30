import { useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { useMemo } from 'react';

import {
  createRuntimeAuthoringOverlayConfig,
  RuntimeRendererConfigProvider,
  RuntimeScreen,
} from '@ankhorage/runtime';

import type {
  EmbeddedTargetNavigation,
  EmbeddedTargetScope,
} from '@/types/embeddedTargetApplication';

import { createTargetCapabilityExecutor } from '../../application/createTargetCapabilityExecutor';
import { resolveInlineContentSlot } from '../../domain/resolveInlineContentSlot';
import { createNestedRouteParams } from '../../utils/createNestedRouteParams';
import { resolveRootNavigation } from '../../utils/resolveRootNavigation';

import { createInlineEditingNodePropsResolver } from './createInlineEditingNodePropsResolver';

/*** Render one target screen with route parameters and navigation bound to the inner Navigator. */
export function EmbeddedTargetScreen({
  authoringScreenId,
  scope,
  screenId,
}: {
  readonly scope: EmbeddedTargetScope;
  readonly screenId: string;
  readonly authoringScreenId?: string;
}) {
  const navigation = useNavigation<EmbeddedTargetNavigation>();
  const route = useRoute();
  const isFocused = useIsFocused();
  const { manifest } = scope;
  const presentedScreenId =
    isFocused &&
    authoringScreenId !== undefined &&
    Object.values(manifest.screens).some(({ id }) => id === authoringScreenId)
      ? authoringScreenId
      : screenId;
  const screen = Object.values(manifest.screens).find(({ id }) => id === presentedScreenId);
  const executeCapability = useMemo(
    () =>
      createTargetCapabilityExecutor({
        apiExecutor: scope.apiExecutor,
        authoringExecutor: scope.authoringExecutor,
        navigation: {
          navigate: (chain, params) => {
            const [first, ...rest] = chain;
            resolveRootNavigation(navigation).navigate(
              first,
              createNestedRouteParams(rest, params),
            );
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
          const target = { nodeId: args.componentId, screenId: presentedScreenId };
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
    [authoringOverlayAdapter, inlineEditing, manifest, presentedScreenId],
  );
  const resolveNodeProps = useMemo(
    () => createInlineEditingNodePropsResolver(manifest, presentedScreenId, inlineEditing),
    [inlineEditing, manifest, presentedScreenId],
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
      resolveMediaAsset: scope.resolveMediaAsset,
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
