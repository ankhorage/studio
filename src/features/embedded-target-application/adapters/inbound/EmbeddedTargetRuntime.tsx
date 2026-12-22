import type { AppManifest, StateAdapter } from '@ankhorage/contracts';
import { createExpoRuntimeEventCapabilityResolver } from '@ankhorage/expo-runtime/capability-bridge';
import { resolveExpoRuntimePlan } from '@ankhorage/expo-runtime/planning';
import { ExpoRuntimeProviders } from '@ankhorage/expo-runtime/providers';
import { resolveExpoRouterRoute } from '@ankhorage/navigator';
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
import { createLiveAuthoringConfiguration } from '../../domain/createLiveAuthoringConfiguration';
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
  const navigator = useMemo(() => {
    if (authoringConfiguration === undefined) return manifest.navigator;
    const routes = authoringConfiguration.routes.flatMap((route) => {
      if (route.availability !== 'manifest-ready') return [];
      const resolved = resolveExpoRouterRoute({
        id: route.id,
        parameters:
          route.id === 'screen-detail'
            ? [{ location: 'path', name: 'screenId' }]
            : route.id === 'properties' || route.id === 'bindings'
              ? [{ location: 'path', name: 'nodeId' }]
              : [],
        pathname: route.pathname,
      });
      return [
        {
          expoRouterPath: resolved.expoRouterPath,
          name: route.id,
          path: resolved.pathname,
          screenId: route.id,
        },
      ];
    });
    return { ...manifest.navigator, routes: [...manifest.navigator.routes, ...routes] };
  }, [authoringConfiguration, manifest.navigator]);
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
      projectId,
      registry,
      resultSlots,
      revisionId,
      authoringState.selectedComponentId,
      writeResultSlot,
    ],
  );

  return (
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
              renderScreen={({ screenId }) =>
                authoringConfiguration?.routes.some(
                  ({ availability, id }) => availability === 'manifest-ready' && id === screenId,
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
  );
}
