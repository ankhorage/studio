import type { AppManifest } from '@ankhorage/contracts';
import {
  type RuntimeCapabilityExecutor,
  RuntimeRendererConfigProvider,
  RuntimeScreen,
  useManifest,
  useRuntimeRendererConfig,
} from '@ankhorage/runtime';
import { updateManifestUiNodeProperty } from '@ankhorage/templates/authoring';
import { createZoraComponentRegistry } from '@ankhorage/zora';
import { useCallback, useMemo } from 'react';

import { resolvePropertiesInspector } from '../../domain/resolvePropertiesInspector';

const PROPERTIES_INSPECTOR_CAPABILITY = 'studio.authoring.updateProperty';
const PROPERTIES_INSPECTOR_SCREEN_ID = 'studio-properties-inspector';

/*** Render Studio's manifest-authored property controls with a narrow Templates mutation host. */
export function ManifestPropertiesInspector({
  manifest,
  selectedComponentId,
  onManifestChange,
}: {
  readonly manifest: AppManifest;
  readonly selectedComponentId: string | undefined;
  readonly onManifestChange: (manifest: AppManifest) => void;
}) {
  const studioManifest = useManifest();
  const inheritedConfig = useRuntimeRendererConfig();
  const inheritedCapabilityExecutor = inheritedConfig.executeCapability;
  const registry = useMemo(createZoraComponentRegistry, []);
  const inspector = useMemo(
    () => resolvePropertiesInspector(manifest, selectedComponentId),
    [manifest, selectedComponentId],
  );
  const executeCapability = useCallback<RuntimeCapabilityExecutor>(
    async (args) => {
      if (args.capability !== PROPERTIES_INSPECTOR_CAPABILITY) {
        return (
          (await inheritedCapabilityExecutor?.(args)) ?? {
            diagnostics: [
              {
                code: 'missing-operation',
                message: `Capability '${args.capability}' has no configured executor.`,
                severity: 'error',
              },
            ],
            ok: false,
          }
        );
      }

      const input = readPropertyUpdateInput(args.input);
      if (input?.nodeId !== inspector.nodeId) {
        return rejected('The selected component property update is invalid or stale.');
      }

      const updated = updateManifestUiNodeProperty(manifest, input);
      if (updated.status === 'rejected') {
        return {
          diagnostics: updated.diagnostics.map(({ code, message }) => ({
            code,
            message,
            severity: 'error' as const,
          })),
          ok: false,
        };
      }

      onManifestChange(updated.manifest);
      return { data: null, ok: true };
    },
    [inheritedCapabilityExecutor, inspector.nodeId, manifest, onManifestChange],
  );
  const screen = Object.values(studioManifest.screens).find(
    ({ id }) => id === PROPERTIES_INSPECTOR_SCREEN_ID,
  );

  if (screen === undefined) {
    throw new Error(`Studio manifest is missing screen '${PROPERTIES_INSPECTOR_SCREEN_ID}'.`);
  }

  return (
    <RuntimeRendererConfigProvider
      value={{ bindingContext: { propertiesInspector: inspector }, executeCapability }}
    >
      <RuntimeScreen manifest={studioManifest} registry={registry} screen={screen} />
    </RuntimeRendererConfigProvider>
  );
}

/*** Validate the small serializable input accepted by Studio's Templates mutation capability. */
function readPropertyUpdateInput(
  value: unknown,
): { readonly nodeId: string; readonly property: string; readonly value: string } | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  const { nodeId, property, value: propertyValue } = value as Record<string, unknown>;
  return typeof nodeId === 'string' &&
    typeof property === 'string' &&
    typeof propertyValue === 'string'
    ? { nodeId, property, value: propertyValue }
    : undefined;
}

/*** Return one Runtime-shaped diagnostic for an invalid local authoring capability request. */
function rejected(message: string) {
  return {
    diagnostics: [{ code: 'invalid-input', message, severity: 'error' as const }],
    ok: false as const,
  };
}
