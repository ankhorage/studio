import { expect, test } from 'bun:test';

import { dispatchRuntimeComponentEvent, resolveRuntimeBindingsAsync } from '@ankhorage/runtime';
import { createLegendStateAdapter } from '@ankhorage/state-legend';

import manifest from './ankh.manifest';

const project = {
  id: 'aurora',
  name: 'Aurora',
  revisionId: 'r3',
  updatedLabel: '26 Jan 2026, 09:37 UTC',
};

test('keeps Open workspace disabled until a project is selected for the detail surface', async () => {
  const stateAdapter = createLegendStateAdapter();
  const resolveAsync = async (id: string) =>
    (
      await resolveRuntimeBindingsAsync({
        dataBindings: manifest.dataBindings,
        node: { id, type: 'View' },
        stateAdapter,
      } as never)
    ).props;

  expect((await resolveAsync('project-detail-open')).disabled).toBe(true);
  expect((await resolveAsync('project-detail')).title).toBe('No project selected');

  const diagnostics = await dispatchRuntimeComponentEvent({
    context: { project },
    dataBindings: manifest.dataBindings,
    event: { payload: {}, sourceNodeId: 'project-details', type: 'button.press' },
    eventName: 'press',
    executeCapability: ({ input }) => {
      const { path, value } = input as { path: string; value: unknown };
      stateAdapter.set(path, value as never);
      return Promise.resolve({ ok: true, data: null });
    },
    node: { id: 'project-details', type: 'Button' },
    stateAdapter,
  });

  expect(diagnostics).toEqual([]);
  expect((await resolveAsync('project-detail-open')).disabled).toBe(false);
  expect((await resolveAsync('project-detail')).title).toBe('Aurora');
  expect((await resolveAsync('project-detail-updated')).text).toBe(
    'Last updated: 26 Jan 2026, 09:37 UTC',
  );
});
