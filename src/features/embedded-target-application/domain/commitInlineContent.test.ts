import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';

import { commitInlineContent } from './commitInlineContent';
import { resolveInlineContentSlot } from './resolveInlineContentSlot';

const screenId = 'studio-workspace';

test('commits an inline edit immutably through the Templates mutation', () => {
  const target = { nodeId: 'create-project', screenId };
  const updated = commitInlineContent(manifest, target, 'Start project');

  expect(updated).toBeDefined();
  expect(resolveInlineContentSlot(updated ?? manifest, target)?.value).toBe('Start project');
  expect(resolveInlineContentSlot(manifest, target)?.value).toBe('Create project');
});

test('returns the same manifest for an unchanged value and rejects stale targets', () => {
  expect(
    commitInlineContent(manifest, { nodeId: 'create-project', screenId }, 'Create project'),
  ).toBe(manifest);
  expect(commitInlineContent(manifest, { nodeId: 'missing', screenId }, 'x')).toBeUndefined();
});
