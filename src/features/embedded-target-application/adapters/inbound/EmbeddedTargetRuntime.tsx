import type { AppManifest, StateAdapter } from '@ankhorage/contracts';
import { createExpoRuntimeEventCapabilityResolver } from '@ankhorage/expo-runtime/capability-bridge';
import { resolveExpoRuntimePlan } from '@ankhorage/expo-runtime/planning';
import { ExpoRuntimeProviders } from '@ankhorage/expo-runtime/providers';
import { EmbeddedNavigator } from '@ankhorage/navigator/embedded';
import {
  createRuntimeApiCapabilityExecutor,
  createRuntimeMemoryStateAdapter,
  ManifestProvider,
  type RuntimeBindingResultCache,
  type RuntimeBindingResultWriter,
  useRuntimeRendererConfig,
} from '@ankhorage/runtime';
import {
  createRuntimeAuthoringOverlayAdapter,
  RuntimeAuthoringOverlay,
  ZORA_COMPONENT_REGISTRY,
  ZoraProvider,
} from '@ankhorage/zora';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import { View } from '@ankhorage/zora/view';
import { type ParamListBase, useNavigationContainerRef } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';

import type {
  EmbeddedTargetAuthoringState,
  EmbeddedTargetInlineEditing,
  EmbeddedTargetScope,
  EmbeddedTargetSelection,
} from '@/types/embeddedTargetApplication';
import { blankRecordValues } from '@/utils/blankRecordValues';

import { createTemplateManifestMutationExecutor } from '../../application/createTemplateManifestMutationExecutor';
import { commitInlineContent } from '../../domain/commitInlineContent';
import { createAuthoringNavigationItems } from '../../domain/createAuthoringNavigationItems';
import { createEmbeddedTargetNavigator } from '../../domain/createEmbeddedTargetNavigator';
import { createLiveAuthoringConfiguration } from '../../domain/createLiveAuthoringConfiguration';
import { isEmbeddedTargetAuthoringRoute } from '../../domain/isEmbeddedTargetAuthoringRoute';
import { EmbeddedTargetAuthoringNavigation } from './EmbeddedTargetAuthoringNavigation';
import { EmbeddedTargetAuthoringRoute } from './EmbeddedTargetAuthoringRoute';
import { EmbeddedTargetScreen } from './EmbeddedTargetScreen';

const resolveEventCapability = createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META);

/*** Mount one target application with its own theme, state, navigation, providers and capabilities. */
export function EmbeddedTargetRuntime({
  authoringState,
  manifest,
  onManifestChange,
  onSelectionChange,
  projectId,
  revisionId,
  stateAdapter: authoringStateAdapter,
}: {
  readonly authoringState: EmbeddedTargetAuthoringState;
  readonly manifest: AppManifest;
  readonly onManifestChange: (manifest: AppManifest) => void;
  readonly onSelectionChange: (componentId: string | undefined) => void;
  readonly projectId?: string;
  readonly revisionId?: string;
  readonly stateAdapter: StateAdapter | undefined;
}) {
  const inheritedConfig = useRuntimeRendererConfig();
  const navigationRef = useNavigationContainerRef<ParamListBase>();
  const [resultSlots, setResultSlots] = useState<RuntimeBindingResultCache>({});
  const writeResultSlot = useCallback<RuntimeBindingResultWriter>((slot, value) => {
    setResultSlots((current) => ({ ...current, [slot]: value }));
  }, []);
  const plan = useMemo(() => resolveExpoRuntimePlan(manifest), [manifest]);
  const registry = ZORA_COMPONENT_REGISTRY;
  const authoringOverlayAdapter = useMemo(
    () => createRuntimeAuthoringOverlayAdapter({ mode: authoringState.mode }),
    [authoringState.mode],
  );
  const [editing, setEditing] = useState<EmbeddedTargetSelection>();
  // Editing is only meaningful for the selected node in Edit mode, so it is derived, not synchronized.
  const activeEditing =
    authoringState.mode === 'edit' && editing?.nodeId === authoringState.selectedComponentId
      ? editing
      : undefined;
  const inlineEditing = useMemo<EmbeddedTargetInlineEditing>(
    () => ({
      editing: activeEditing,
      onBegin: setEditing,
      onCancel: () => setEditing(undefined),
      onCommit: (value) => {
        setEditing(undefined);
        if (activeEditing === undefined) return;
        const updated = commitInlineContent(manifest, activeEditing, value);
        if (updated !== undefined && updated !== manifest) onManifestChange(updated);
      },
      selectedComponentId: authoringState.selectedComponentId,
    }),
    [activeEditing, authoringState.selectedComponentId, manifest, onManifestChange],
  );
  // A target-owned adapter prevents the target from falling back to Studio's inherited state.
  const stateAdapter = useMemo(createRuntimeMemoryStateAdapter, []);
  const apiExecutor = useMemo(
    () =>
      createRuntimeApiCapabilityExecutor({
        apis: manifest.infra.apis ?? {},
        // Studio exposes no broker for target APIs; fail closed instead of reaching Studio's own host.
        operationTransport: () =>
          Promise.resolve({
            diagnostics: [
              {
                code: 'adapter-error',
                message: 'The target application API operation is unavailable in Studio.',
                severity: 'error',
              },
            ],
            ok: false,
          }),
      }),
    [manifest.infra.apis],
  );
  const authoringExecutor = useMemo(
    () =>
      authoringState.mode !== 'edit' || projectId === undefined || revisionId === undefined
        ? undefined
        : createTemplateManifestMutationExecutor({
            manifest,
            onManifestChange,
            projectId,
            revisionId,
          }),
    [authoringState.mode, manifest, onManifestChange, projectId, revisionId],
  );
  const authoringConfiguration = useMemo(
    () =>
      projectId === undefined || revisionId === undefined
        ? undefined
        : createLiveAuthoringConfiguration(manifest, projectId, revisionId, {
            nodeId: authoringState.selectedComponentId,
          }),
    [authoringState.selectedComponentId, manifest, projectId, revisionId],
  );
  const navigator = useMemo(
    () => createEmbeddedTargetNavigator(manifest, authoringConfiguration, authoringState.mode),
    [authoringConfiguration, authoringState.mode, manifest],
  );
  const authoringNavigationItems = useMemo(
    () =>
      authoringConfiguration === undefined
        ? []
        : createAuthoringNavigationItems(
            navigator,
            manifest.navigator,
            authoringConfiguration.routes,
            authoringState.selectedComponentId,
          ),
    [authoringConfiguration, authoringState.selectedComponentId, manifest.navigator, navigator],
  );
  const scope = useMemo<EmbeddedTargetScope>(
    () => ({
      apiExecutor,
      authoringExecutor,
      authoringOverlayAdapter,
      inlineEditing,
      isolation: {
        bindingContext: blankRecordValues(inheritedConfig.bindingContext),
        capabilityValues: blankRecordValues(inheritedConfig.capabilityValues),
        resultSlots: blankRecordValues(inheritedConfig.resultSlots),
      },
      manifest,
      navigator,
      onSelectionChange,
      projectId,
      registry,
      resolveEventCapability,
      resultSlots,
      revisionId,
      selectedComponentId: authoringState.selectedComponentId,
      writeResultSlot,
    }),
    [
      apiExecutor,
      authoringExecutor,
      authoringOverlayAdapter,
      inheritedConfig.bindingContext,
      inheritedConfig.capabilityValues,
      inheritedConfig.resultSlots,
      inlineEditing,
      manifest,
      navigator,
      onSelectionChange,
      projectId,
      registry,
      resultSlots,
      revisionId,
      authoringState.selectedComponentId,
      writeResultSlot,
    ],
  );

  return (
    <View flex={1} minHeight={0}>
      {/* Studio chrome stays outside the target's tree and theme and reaches it only by reference. */}
      <EmbeddedTargetAuthoringNavigation
        items={authoringNavigationItems}
        navigation={navigationRef}
      />
      <View flex={1} minHeight={0}>
        <ZoraProvider
          mode={manifest.activeThemeMode}
          themeConfig={manifest.themes[manifest.activeThemeId]}
        >
          <ExpoRuntimeProviders providers={plan.providers}>
            <ManifestProvider manifest={manifest} stateAdapter={stateAdapter}>
              <RuntimeAuthoringOverlay
                mode={authoringState.mode}
                onSelectionChange={onSelectionChange}
                selectedComponentId={authoringState.selectedComponentId}
              >
                <EmbeddedNavigator
                  manifest={navigator}
                  navigationRef={navigationRef}
                  renderScreen={({ route, screenId }) =>
                    authoringConfiguration !== undefined &&
                    isEmbeddedTargetAuthoringRoute(
                      route,
                      authoringConfiguration.routes,
                      manifest.navigator,
                    ) ? (
                      <EmbeddedTargetAuthoringRoute
                        authoringStateAdapter={authoringStateAdapter}
                        scope={scope}
                        screenId={screenId}
                      />
                    ) : (
                      <EmbeddedTargetScreen scope={scope} screenId={screenId} />
                    )
                  }
                />
              </RuntimeAuthoringOverlay>
            </ManifestProvider>
          </ExpoRuntimeProviders>
        </ZoraProvider>
      </View>
    </View>
  );
}
