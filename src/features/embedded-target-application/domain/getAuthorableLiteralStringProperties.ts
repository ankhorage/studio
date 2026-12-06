import type { ZoraComponentMeta, ZoraComponentPropSchema } from '@ankhorage/zora/metadata';

/*** Select the published instance properties that Templates can update as literal strings. */
export function getAuthorableLiteralStringProperties(
  component: ZoraComponentMeta,
): Readonly<Record<string, ZoraComponentPropSchema>> {
  return Object.fromEntries(
    Object.entries(component.props).filter(
      ([, property]) => property.authoring?.authority === 'instance' && property.type === 'string',
    ),
  );
}
