import { expect, test } from 'bun:test';

import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';

import { createProjectAuthoringStateStore } from './createProjectAuthoringStateStore';

test('keeps mode and selection isolated for each embedded project', () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const firstProject = createProjectAuthoringStateStore(stateAdapter, 'first-project');
  const secondProject = createProjectAuthoringStateStore(stateAdapter, 'second-project');
  const unsubscribe = firstProject.subscribe(() => undefined);

  expect(firstProject.getSnapshot()).toEqual({ mode: 'preview', selectedComponentId: undefined });
  stateAdapter.set(['workspace', 'authoring', 'first-project', 'mode'], 'edit');
  firstProject.setSelectedComponentId('first-button');

  expect(firstProject.getSnapshot()).toEqual({
    mode: 'edit',
    selectedComponentId: 'first-button',
  });
  expect(secondProject.getSnapshot()).toEqual({ mode: 'preview', selectedComponentId: undefined });
  unsubscribe();
});

test('writes the chosen mode to the open project only', () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const store = createProjectAuthoringStateStore(stateAdapter, 'first-project');
  const unsubscribe = store.subscribe(() => undefined);

  store.setMode('edit');

  expect(store.getSnapshot().mode).toBe('edit');
  expect(createProjectAuthoringStateStore(stateAdapter, 'second-project').getSnapshot().mode).toBe(
    'preview',
  );
  unsubscribe();
});
