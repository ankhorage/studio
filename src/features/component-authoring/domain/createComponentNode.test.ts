import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import { expect, test } from 'bun:test';

import { createComponentNode } from './createComponentNode';

test('constructs a node with the explicit identity and copied blueprint defaults', () => {
  const first = createComponentNode({ id: 'title', type: 'Text' });
  const second = createComponentNode({ id: 'subtitle', type: 'Text' });
  const { defaultProps } = ZORA_COMPONENT_META.Text.blueprint ?? {};

  expect(first).toEqual({ ok: true, node: { id: 'title', type: 'Text', props: defaultProps } });
  if (!first.ok || !second.ok) throw new Error('Expected both nodes to be constructed.');
  expect(first.node.props).not.toBe(second.node.props);
  expect(first.node.props).not.toBe(defaultProps);
});

test.each(['', '  ', ' title', '__proto__', 'constructor'])('rejects node identity %j', (id) => {
  expect(createComponentNode({ id, type: 'Text' })).toEqual({
    ok: false,
    reason: 'invalid-node-id',
  });
});

test.each(['Unknown', 'View', 'MissingElement', 'toString'])('rejects component %s', (type) => {
  expect(createComponentNode({ id: 'node', type })).toEqual({
    ok: false,
    reason: 'unsupported-component',
  });
});
