import {
  type AppManifest,
  isSerializableValue,
  type SerializableValue,
  type UiNode,
} from '@ankhorage/contracts';
import { collectBindingCapabilityOptions } from '@ankhorage/runtime';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import type { AuthoringDraftValues } from '@/types/authoringDraft';

import { createAuthoringBindingCapabilities } from './createAuthoringBindingCapabilities';

/***
 * Read the initial input drafts of one node from its manifest values, existing bindings and the
 * published ZORA property defaults. A draft without such a source is left absent, never invented.
 */
export function createAuthoringDraftSeeds(
  manifest: AppManifest,
  node: UiNode,
): AuthoringDraftValues {
  const component = Object.values(ZORA_COMPONENT_META).find(({ name }) => name === node.type);
  const current = (name: string): unknown =>
    readEntry(node.props, name) ?? readEntry(component?.props, name)?.default;
  const bound = readEntry(manifest.dataBindings, node.id)?.props;
  const target = collectBindingCapabilityOptions(createAuthoringBindingCapabilities(manifest)).find(
    ({ capability }) => capability.binding.bindableAs.includes('target'),
  );
  const events = Object.keys({ ...component?.events, ...component?.bindings?.events });

  return {
    eventBindings:
      target === undefined
        ? {}
        : Object.fromEntries(
            events.map((name) => [name, { target: { capability: target.capability.id } }]),
          ),
    propBindings: createDefinedRecord(Object.keys(component?.bindings?.props ?? {}), (name) => {
      const binding = readEntry(bound, name);
      if (binding !== undefined) return binding;
      const value = current(name);
      return value === undefined ? undefined : { value: { kind: 'literal', value } };
    }),
    properties: createDefinedRecord(
      Object.entries(component?.props ?? {}).flatMap(([name, schema]) =>
        schema.authoring?.authority === 'instance' ? [name] : [],
      ),
      current,
    ),
  };
}

/*** Keep only the names for which a serializable owner value exists. */
function createDefinedRecord(
  names: readonly string[],
  read: (name: string) => unknown,
): Readonly<Record<string, SerializableValue>> {
  return Object.fromEntries(
    names.flatMap((name) => {
      const value = read(name);
      return value !== undefined && isSerializableValue(value) ? [[name, value] as const] : [];
    }),
  );
}

/*** Read one own record entry without indexing a dynamic field name. */
function readEntry<T>(value: Readonly<Record<string, T>> | undefined, key: string): T | undefined {
  return Object.entries(value ?? {}).find(([entryKey]) => entryKey === key)?.[1];
}
