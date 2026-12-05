import type { AppManifest } from '@ankhorage/contracts';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import type { EmbeddedTargetSelection } from '@/types/embeddedTargetApplication';

import { getAuthorableLiteralStringProperties } from './getAuthorableLiteralStringProperties';

/*** Project a selected manifest node into serializable inspector data and owner resolution diagnostics. */
export function resolvePropertiesInspector(
  manifest: AppManifest,
  selection: EmbeddedTargetSelection | undefined,
  renderedScreenId: string | undefined,
) {
  if (selection === undefined) {
    return unavailablePropertiesInspector(
      'No component selected.',
      'Select a component in the target application to view its editable properties.',
    );
  }

  if (selection.screenId !== renderedScreenId) {
    return unavailablePropertiesInspector(
      'Selection is stale.',
      'Select a component in the currently rendered target screen to edit its properties.',
    );
  }

  const resolution = resolveManifestUiNode(manifest, selection.nodeId, selection.screenId);
  if (resolution.status === 'rejected') {
    return unavailablePropertiesInspector(
      `Cannot edit ${selection.nodeId}.`,
      resolution.diagnostics.map(({ message }) => message).join(' '),
    );
  }

  const component = Object.values(ZORA_COMPONENT_META).find(
    ({ name }) => name === resolution.resolved.node.type,
  );
  if (component === undefined) {
    return unavailablePropertiesInspector(
      `Cannot edit ${resolution.resolved.node.id}.`,
      `Component '${resolution.resolved.node.type}' has no published authoring metadata.`,
    );
  }

  const properties = Object.entries(getAuthorableLiteralStringProperties(component)).map(
    ([name, schema]) => ({
      disabled: isBoundManifestProperty(manifest, selection.nodeId, name),
      label: schema.label ?? name,
      name,
      value: readNodeLiteralStringProperty(resolution.resolved.node.props, name),
    }),
  );
  return {
    diagnostics: [`Resolved at ${resolution.resolved.path}.`],
    nodeId: selection.nodeId,
    properties,
    screenId: selection.screenId,
    title: `${resolution.resolved.node.type} (${resolution.resolved.node.id})`,
  };
}

/*** Return the serializable, fail-closed inspector state for an uneditable selection. */
function unavailablePropertiesInspector(title: string, diagnostic: string) {
  return { diagnostics: [diagnostic], nodeId: null, properties: [], screenId: null, title };
}

/*** Read one literal string property without treating arbitrary manifest keys as trusted indexes. */
function readNodeLiteralStringProperty(props: Record<string, unknown> | undefined, name: string) {
  const value = Object.entries(props ?? {}).find(([property]) => property === name)?.[1];
  return typeof value === 'string' ? value : '';
}

/*** Keep bound effective values read-only while Templates remains the mutation authority. */
function isBoundManifestProperty(manifest: AppManifest, nodeId: string, property: string) {
  return Object.values(manifest.dataBindings ?? {}).some(
    (binding) =>
      binding.componentId === nodeId &&
      Object.entries(binding.props ?? {}).some(([name]) => name === property),
  );
}
