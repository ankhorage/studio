import { expect, mock, test } from 'bun:test';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// react-native-web ships no type declarations, so it is loaded through a plain string specifier.
const reactNativeWebModule = ['react-native', 'web'].join('-');
const reactNativeWeb = (await import(reactNativeWebModule)) as {
  readonly StyleSheet: { getSheet(): { readonly textContent: string } };
};
await mock.module('react-native', () => reactNativeWeb);
const { InlineContentEditor } = await import('./InlineContentEditor');

const markup = renderToStaticMarkup(
  createElement(InlineContentEditor, {
    initialValue: 'Welcome home',
    onCancel: () => undefined,
    onCommit: () => undefined,
  }),
);

/*** Read the CSS declarations that react-native-web applied to the first element with a tag. */
function readDeclarations(tag: string): string {
  const classNames = new RegExp(`<${tag}[^>]* class="([^"]*)"`, 'u').exec(markup)?.[1] ?? '';
  const rules = reactNativeWeb.StyleSheet.getSheet().textContent.split('\n');
  return classNames
    .split(' ')
    .flatMap((className) => rules.filter((rule) => rule.startsWith(`.${className}{`)))
    .join('\n');
}

test('sizes the editor with a hidden copy of the content it edits', () => {
  expect(markup).toContain('aria-hidden="true"');
  expect(markup).toContain('Welcome home\u200b</span>');
  expect(readDeclarations('textarea')).toContain('position:absolute');
});

test('takes typography from the rendered content instead of the default input style', () => {
  const declarations = readDeclarations('textarea');
  for (const property of ['font-family', 'font-size', 'font-weight', 'line-height', 'color']) {
    expect(declarations).toContain(`{${property}:inherit;}`);
  }
  expect(declarations).toContain('text-align:inherit');
});
