import { type ParamListBase, useNavigationContainerRef } from '@react-navigation/native';
import { type Dispatch, type SetStateAction, useCallback, useMemo, useState } from 'react';
import type { ImageSourcePropType } from 'react-native';

import type { AppManifest, StateAdapter } from '@ankhorage/contracts';
import type { MediaAssetReference } from '@ankhorage/contracts/media';
import { createExpoRuntimeEventCapabilityResolver } from '@ankhorage/expo-runtime/capability-bridge';
import { createNavigatorAppearanceResolvers } from '@ankhorage/expo-runtime/navigator-appearance';
import { resolveExpoRuntimePlan } from '@ankhorage/expo-runtime/planning';
import { ExpoRuntimeProviders } from '@ankhorage/expo-runtime/providers';
import { EmbeddedNavigator } from '@ankhorage/navigator/embedded';
import {
  createRuntimeApiCapabilityExecutor,
  createRuntimeMemoryStateAdapter,
  ManifestProvider,
  type RuntimeBindingResultCache,
  type RuntimeBindingResultWriter,
  type RuntimeMediaAssetResolver,
  useRuntimeRendererConfig,
} from '@ankhorage/runtime';
import {
  createRuntimeAuthoringOverlayAdapter,
  RuntimeAuthoringOverlay,
  ZORA_COMPONENT_REGISTRY,
  ZoraProvider,
} from '@ankhorage/zora';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import type {
  AuthoringMediaStorageHost,
  EmbeddedTargetAuthoringState,
  EmbeddedTargetAuthoringToolState,
  EmbeddedTargetInlineEditing,
  EmbeddedTargetScope,
  EmbeddedTargetSelection,
} from '@/types/embeddedTargetApplication';
import { blankRecordValues } from '@/utils/blankRecordValues';

import { createAuthoringMediaStorageExecutor } from '../../application/createAuthoringMediaStorageExecutor';
import { createTemplateManifestMutationExecutor } from '../../application/createTemplateManifestMutationExecutor';
import { commitInlineContent } from '../../domain/commitInlineContent';

import { EmbeddedTargetAuthoringWorkspace } from './EmbeddedTargetAuthoringWorkspace';
import { EmbeddedTargetScreen } from './EmbeddedTargetScreen';

const resolveEventCapability = createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META);

/*** Mount one target application with its own theme, state, navigation, providers and capabilities. */
export function EmbeddedTargetRuntime({
  authoringState,
  manifest,
  mediaStorage,
  mediaUris,
  onManifestChange,
  onSelectionChange,
  onToolsChange,
  projectId,
  resolveMediaAsset,
  revisionId,
  stateAdapter: authoringStateAdapter,
  tools,
}: {
  readonly authoringState: EmbeddedTargetAuthoringState;
  readonly manifest: AppManifest;
  readonly mediaUris: Readonly<Record<string, string>>;
  readonly onToolsChange: Dispatch<SetStateAction<EmbeddedTargetAuthoringToolState>>;
  readonly stateAdapter: StateAdapter | undefined;
  readonly tools: EmbeddedTargetAuthoringToolState;
  /** Present only while the live draft equals the saved revision the host would extend. */
  readonly mediaStorage?: AuthoringMediaStorageHost;
  readonly projectId?: string;
  readonly resolveMediaAsset?: RuntimeMediaAssetResolver;
  readonly revisionId?: string;
  readonly onManifestChange: (manifest: AppManifest) => void;
  readonly onSelectionChange: (componentId: string | undefined) => void;
}) {
  const inheritedConfig = useRuntimeRendererConfig();
  const navigationRef = useNavigationContainerRef<ParamListBase>();
  const [resultSlots, setResultSlots] = useState<RuntimeBindingResultCache>({});
  const writeResultSlot = useCallback<RuntimeBindingResultWriter>((slot, value) => {
    setResultSlots((current) => ({ ...current, [slot]: value }));
  }, []);
  const plan = useMemo(() => resolveExpoRuntimePlan(manifest), [manifest]);
  const registry = ZORA_COMPONENT_REGISTRY;
  const { resolveNavigatorThemeRole } = useMemo(
    () => createNavigatorAppearanceResolvers(manifest, {}),
    [manifest],
  );
  const resolveNavigatorBrandingMedia = useMemo(
    () =>
      ({ mediaId }: MediaAssetReference): ImageSourcePropType => {
        if (Object.entries(manifest.media?.assets ?? {}).every(([id]) => id !== mediaId))
          throw new Error(`Navigator branding media is missing: '${mediaId}'.`);
        const uri = Object.entries(mediaUris).find(([id]) => id === mediaId)?.[1];
        if (uri === undefined)
          throw new Error(`Navigator branding media is unavailable: '${mediaId}'.`);
        return { uri };
      },
    [manifest.media?.assets, mediaUris],
  );
  const iconSourceResolver = useMemo(
    () =>
      (source: MediaAssetReference): ImageSourcePropType => {
        const uri = Object.entries(mediaUris).find(([id]) => id === source.mediaId)?.[1];
        return uri === undefined ? {} : { uri };
      },
    [mediaUris],
  );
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
        if (activeEditing === undefined || mediaStorage?.pending.current === true) return;
        const updated = commitInlineContent(manifest, activeEditing, value);
        if (updated !== undefined && updated !== manifest) onManifestChange(updated);
      },
      selectedComponentId: authoringState.selectedComponentId,
    }),
    [activeEditing, authoringState.selectedComponentId, manifest, mediaStorage, onManifestChange],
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
  const authoringExecutor = useMemo(() => {
    if (authoringState.mode !== 'edit' || projectId === undefined || revisionId === undefined)
      return undefined;
    const draft = { manifest, projectId, revisionId };
    const baseExecutor = createTemplateManifestMutationExecutor({ ...draft, onManifestChange });
    return mediaStorage === undefined
      ? baseExecutor
      : createAuthoringMediaStorageExecutor({ ...draft, ...mediaStorage, baseExecutor });
  }, [authoringState.mode, manifest, mediaStorage, onManifestChange, projectId, revisionId]);
  const scope = useMemo<EmbeddedTargetScope>(
    () => ({
      apiExecutor,
      authoringExecutor,
      authoringOverlayAdapter,
      canStoreMedia: mediaStorage !== undefined,
      inlineEditing,
      isolation: {
        bindingContext: blankRecordValues(inheritedConfig.bindingContext),
        capabilityValues: blankRecordValues(inheritedConfig.capabilityValues),
        resultSlots: blankRecordValues(inheritedConfig.resultSlots),
      },
      manifest,
      mediaUris,
      navigator: manifest.navigator,
      onSelectionChange,
      projectId,
      registry,
      resolveEventCapability,
      resolveMediaAsset,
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
      mediaStorage,
      mediaUris,
      onSelectionChange,
      projectId,
      registry,
      resolveMediaAsset,
      resultSlots,
      revisionId,
      authoringState.selectedComponentId,
      writeResultSlot,
    ],
  );

  return (
    <EmbeddedTargetAuthoringWorkspace
      authoringStateAdapter={authoringStateAdapter}
      scope={scope}
      tools={tools}
      onToolsChange={onToolsChange}
    >
      {/* The target's own sheet host keeps its sheets out of the Studio tools' host. */}
      <ZoraProvider
        bottomSheet
        mode={manifest.activeThemeMode}
        themeConfig={manifest.themes[manifest.activeThemeId]}
      >
        <ExpoRuntimeProviders providers={plan.providers}>
          <ManifestProvider manifest={manifest} stateAdapter={stateAdapter}>
            <RuntimeAuthoringOverlay
              mode={authoringState.mode}
              selectedComponentId={authoringState.selectedComponentId}
              onSelectionChange={onSelectionChange}
            >
              <EmbeddedNavigator
                brandingMediaResolver={resolveNavigatorBrandingMedia}
                iconSourceResolver={iconSourceResolver}
                manifest={manifest.navigator}
                navigationRef={navigationRef}
                renderScreen={({ screenId }) => (
                  <EmbeddedTargetScreen
                    authoringScreenId={authoringState.mode === 'edit' ? tools.screenId : undefined}
                    scope={scope}
                    screenId={screenId}
                  />
                )}
                themeRoleResolver={resolveNavigatorThemeRole}
              />
            </RuntimeAuthoringOverlay>
          </ManifestProvider>
        </ExpoRuntimeProviders>
      </ZoraProvider>
    </EmbeddedTargetAuthoringWorkspace>
  );
}
