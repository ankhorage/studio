import type { AppManifest } from '@ankhorage/contracts';
import { createExpoRuntimeEventCapabilityResolver } from '@ankhorage/expo-runtime/capability-bridge';
import { resolveExpoRuntimePlan } from '@ankhorage/expo-runtime/planning';
import { ExpoRuntimeProviders } from '@ankhorage/expo-runtime/providers';
import { EmbeddedNavigator } from '@ankhorage/navigator/embedded';
import {
  createRuntimeApiCapabilityExecutor,
  createRuntimeAuthoringOverlayConfig,
  createRuntimeMemoryStateAdapter,
  ManifestProvider,
  type RuntimeBindingResultCache,
  type RuntimeBindingResultWriter,
  useRuntimeRendererConfig,
} from '@ankhorage/runtime';
import {
  createRuntimeAuthoringOverlayAdapter,
  createZoraComponentRegistry,
  ZoraProvider,
} from '@ankhorage/zora';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import { useCallback, useMemo, useState } from 'react';

import type {
  EmbeddedTargetAuthoringState,
  EmbeddedTargetScope,
  EmbeddedTargetSelection,
} from '@/types/embeddedTargetApplication';
import { blankRecordValues } from '@/utils/blankRecordValues';

import { EmbeddedTargetScreen } from './EmbeddedTargetScreen';

const resolveEventCapability = createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META);

/*** Mount one target application with its own theme, state, navigation, providers and capabilities. */
export function EmbeddedTargetRuntime({
  authoringState,
  manifest,
  onSelectionChange,
  onRenderedScreenChange,
}: {
  readonly authoringState: EmbeddedTargetAuthoringState;
  readonly manifest: AppManifest;
  readonly onRenderedScreenChange: (screenId: string) => void;
  readonly onSelectionChange: (selection: EmbeddedTargetSelection | undefined) => void;
}) {
  const inheritedConfig = useRuntimeRendererConfig();
  const [resultSlots, setResultSlots] = useState<RuntimeBindingResultCache>({});
  const writeResultSlot = useCallback<RuntimeBindingResultWriter>((slot, value) => {
    setResultSlots((current) => ({ ...current, [slot]: value }));
  }, []);
  const plan = useMemo(() => resolveExpoRuntimePlan(manifest), [manifest]);
  const registry = useMemo(createZoraComponentRegistry, []);
  const authoringOverlayConfig = useMemo(
    () =>
      createRuntimeAuthoringOverlayConfig(
        createRuntimeAuthoringOverlayAdapter({ mode: authoringState.mode }),
      ),
    [authoringState.mode],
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
  const scope = useMemo<EmbeddedTargetScope>(
    () => ({
      apiExecutor,
      authoringOverlayConfig,
      isolation: {
        bindingContext: blankRecordValues(inheritedConfig.bindingContext),
        capabilityValues: blankRecordValues(inheritedConfig.capabilityValues),
        resultSlots: blankRecordValues(inheritedConfig.resultSlots),
      },
      manifest,
      registry,
      resolveEventCapability,
      resultSlots,
      writeResultSlot,
    }),
    [
      apiExecutor,
      authoringOverlayConfig,
      inheritedConfig.bindingContext,
      inheritedConfig.capabilityValues,
      inheritedConfig.resultSlots,
      manifest,
      registry,
      resultSlots,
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
          <EmbeddedNavigator
            manifest={manifest.navigator}
            renderScreen={({ screenId }) => (
              <EmbeddedTargetScreen
                authoringState={authoringState}
                onRenderedScreenChange={onRenderedScreenChange}
                onSelectionChange={onSelectionChange}
                scope={scope}
                screenId={screenId}
              />
            )}
          />
        </ManifestProvider>
      </ExpoRuntimeProviders>
    </ZoraProvider>
  );
}
