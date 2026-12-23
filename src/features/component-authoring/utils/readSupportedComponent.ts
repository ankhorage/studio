import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

/***
 * Resolve published metadata only for components that may be authored: a direct manifest node with a
 * blueprint and no manifest policy restricting its availability.
 */
export function readSupportedComponent(type: string) {
  if (!Object.hasOwn(ZORA_COMPONENT_META, type)) return undefined;
  const meta = Object.values(ZORA_COMPONENT_META).find(({ name }) => name === type);
  if (!meta?.directManifestNode || meta.manifestPolicy !== undefined) return undefined;
  const { blueprint } = meta;
  return blueprint === undefined ? undefined : { ...meta, blueprint };
}
