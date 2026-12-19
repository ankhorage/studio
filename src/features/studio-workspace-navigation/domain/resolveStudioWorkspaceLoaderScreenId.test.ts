import { expect, test } from 'bun:test';

import { resolveStudioWorkspaceLoaderScreenId } from './resolveStudioWorkspaceLoaderScreenId';

test.each([
  [{ projectId: undefined, screenId: 'studio-workspace' }, 'studio-workspace'],
  [{ projectId: 'project-a', screenId: 'studio-project' }, 'studio-project'],
  [{ projectId: 'project-a', screenId: 'studio-build' }, 'studio-project'],
  [{ projectId: 'project-a', screenId: 'studio-release' }, 'studio-project'],
  [{ projectId: 'project-a', screenId: 'studio-operate' }, 'studio-project'],
  [{ projectId: 'project-a', screenId: 'studio-process-engine' }, 'studio-project'],
] as const)('uses %s as the canonical loader screen', (route, expected) => {
  expect(resolveStudioWorkspaceLoaderScreenId(route)).toBe(expected);
});
