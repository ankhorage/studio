import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { expect, test } from 'bun:test';

import { createProjectAuthoringStateStore } from './createProjectAuthoringStateStore';

test('keeps mode and screen-qualified selection isolated for each embedded project', () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const firstProject = createProjectAuthoringStateStore(stateAdapter, 'first-project');
  const secondProject = createProjectAuthoringStateStore(stateAdapter, 'second-project');
  const unsubscribe = firstProject.subscribe(() => undefined);

  expect(firstProject.getSnapshot()).toEqual({ mode: 'preview', selection: undefined });
  stateAdapter.set(['workspace', 'authoring', 'first-project', 'mode'], 'edit');
  firstProject.setSelection({ nodeId: 'first-button', screenId: 'first-screen' });

  expect(firstProject.getSnapshot()).toEqual({
    mode: 'edit',
    selection: { nodeId: 'first-button', screenId: 'first-screen' },
  });
  expect(secondProject.getSnapshot()).toEqual({ mode: 'preview', selection: undefined });
  unsubscribe();
});
