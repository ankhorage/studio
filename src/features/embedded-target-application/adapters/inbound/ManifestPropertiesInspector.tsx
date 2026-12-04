import type { AppManifest } from '@ankhorage/contracts';
import {
  type RuntimeCapabilityExecutor,
  RuntimeRendererConfigProvider,
  RuntimeScreen,
  useManifest,
  useRuntimeRendererConfig,
} from '@ankhorage/runtime';
import {
  resolveManifestUiNode,
  updateManifestUiNodeProperty,
} from '@ankhorage/templates/authoring';
import { createZoraComponentRegistry } from '@ankhorage/zora';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import { useCallback, useMemo } from 'react';

import { getAuthorableLiteralStringProperties } from '../../domain/getAuthorableLiteralStringProperties';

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
      if (input === undefined || input.nodeId !== inspector.nodeId) {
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

/*** Project the selected manifest node into the serializable context consumed by Studio's UiNodes. */
function resolvePropertiesInspector(
  manifest: AppManifest,
  selectedComponentId: string | undefined,
) {
  if (selectedComponentId === undefined) {
    return {
      nodeId: undefined,
      properties: [],
      title: 'Select a component to edit its properties.',
    };
  }

  const resolution = resolveManifestUiNode(manifest, selectedComponentId);
  if (resolution.status === 'rejected') {
    return {
      nodeId: undefined,
      properties: [],
      title: 'Select a component to edit its properties.',
    };
  }

  const component = Object.values(ZORA_COMPONENT_META).find(
    ({ name }) => name === resolution.resolved.node.type,
  );
  if (component === undefined) {
    return {
      nodeId: undefined,
      properties: [],
      title: 'Select a component to edit its properties.',
    };
  }

  const properties = Object.entries(getAuthorableLiteralStringProperties(component)).map(
    ([name, schema]) => ({
      disabled: isBoundManifestProperty(manifest, selectedComponentId, name),
      label: schema.label ?? name,
      name,
      value: readNodeLiteralStringProperty(resolution.resolved.node.props, name),
    }),
  );
  return {
    nodeId: selectedComponentId,
    properties,
    title: `${resolution.resolved.node.type} (${resolution.resolved.node.id})`,
  };
}

/*** Read one literal string property without treating arbitrary manifest keys as trusted indexes. */
function readNodeLiteralStringProperty(props: Record<string, unknown> | undefined, name: string) {
  const value = Object.entries(props ?? {}).find(([property]) => property === name)?.[1];
  return typeof value === 'string' ? value : '';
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

/*** Keep bound effective values read-only while Templates remains the mutation authority. */
function isBoundManifestProperty(manifest: AppManifest, nodeId: string, property: string) {
  return Object.values(manifest.dataBindings ?? {}).some(
    (binding) =>
      binding.componentId === nodeId &&
      Object.entries(binding.props ?? {}).some(([name]) => name === property),
  );
}

/*** Return one Runtime-shaped diagnostic for an invalid local authoring capability request. */
function rejected(message: string) {
  return {
    diagnostics: [{ code: 'invalid-input', message, severity: 'error' as const }],
    ok: false as const,
  };
}
