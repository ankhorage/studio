import type { AppManifest, UiNode } from '@ankhorage/contracts';
import { resolveManifestUiNode, updateManifestUiNodeProperty } from '@ankhorage/templates';
import {
  AuthoringPropertyInspectorAdapter,
  Text,
  TextInput,
  View,
} from '@ankhorage/zora/authoring';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import { getAuthorableLiteralStringProperties } from '../../domain/getAuthorableLiteralStringProperties';

/*** Inspect and live-edit the selected target node through published metadata and Templates APIs. */
export function PropertiesInspector({
  manifest,
  selectedComponentId,
  onManifestChange,
}: {
  readonly manifest: AppManifest;
  readonly selectedComponentId: string | undefined;
  readonly onManifestChange: (manifest: AppManifest) => void;
}) {
  if (selectedComponentId === undefined) return null;

  const resolution = resolveManifestUiNode(manifest, selectedComponentId);
  if (resolution.status === 'rejected') return null;

  const component = Object.values(ZORA_COMPONENT_META).find(
    ({ name }) => name === resolution.resolved.node.type,
  );
  if (component === undefined) return null;

  const properties = getAuthorableLiteralStringProperties(component);
  if (Object.keys(properties).length === 0) return null;

  return (
    <View gap="m">
      <Text>{`${resolution.resolved.node.type} (${resolution.resolved.node.id})`}</Text>
      <AuthoringPropertyInspectorAdapter
        component={{ ...component, props: properties }}
        getPropertyValue={getNodePropertyValue}
        isPropertyDisabled={(node, property) =>
          isBoundManifestProperty(manifest, node.id, property)
        }
        node={resolution.resolved.node}
        onPropertyChange={(_node, property, value) => {
          const updated = updateManifestUiNodeProperty(manifest, {
            nodeId: selectedComponentId,
            property,
            value,
          });
          if (updated.status === 'updated') onManifestChange(updated.manifest);
        }}
        renderProperty={({ disabled, onChange, value }) => (
          <TextInput
            disabled={disabled}
            onChangeText={onChange}
            value={typeof value === 'string' ? value : ''}
          />
        )}
      />
    </View>
  );
}

/*** Read the literal manifest property retained on the selected node. */
function getNodePropertyValue(node: UiNode, property: string) {
  const value = Object.entries(node.props ?? {}).find(([name]) => name === property)?.[1];
  return typeof value === 'string' ? value : undefined;
}

/*** Keep bound effective values read-only so their binding remains the sole source of truth. */
function isBoundManifestProperty(manifest: AppManifest, nodeId: string, property: string) {
  return Object.values(manifest.dataBindings ?? {}).some(
    (binding) =>
      binding.componentId === nodeId &&
      Object.entries(binding.props ?? {}).some(([name]) => name === property),
  );
}
