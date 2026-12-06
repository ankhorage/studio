import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import { expect, test } from 'bun:test';

import { getAuthorableLiteralStringProperties } from './getAuthorableLiteralStringProperties';

test('selects published literal content properties without exposing theme-owned properties', () => {
  expect(Object.keys(getAuthorableLiteralStringProperties(ZORA_COMPONENT_META.Text))).toEqual([
    'text',
    'i18nKey',
  ]);
  expect(Object.keys(getAuthorableLiteralStringProperties(ZORA_COMPONENT_META.Heading))).toEqual([
    'text',
    'i18nKey',
  ]);
  expect(Object.keys(getAuthorableLiteralStringProperties(ZORA_COMPONENT_META.Button))).toEqual([
    'children',
  ]);
});
