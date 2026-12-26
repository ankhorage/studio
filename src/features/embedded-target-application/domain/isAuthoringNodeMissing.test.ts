import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';

import { isAuthoringNodeMissing } from './isAuthoringNodeMissing';

test('reports only a node that no screen of the revision contains', () => {
  expect(isAuthoringNodeMissing(manifest, 'create-project')).toBe(false);
  expect(isAuthoringNodeMissing(manifest, 'removed-node')).toBe(true);
});
