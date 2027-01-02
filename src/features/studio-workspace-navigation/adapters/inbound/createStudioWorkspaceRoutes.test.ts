import { describe, expect, test } from 'bun:test';

import { createStudioWorkspaceRoutes } from './createStudioWorkspaceRoutes';

describe('createStudioWorkspaceRoutes', () => {
  test('gives every visible destination an icon', () => {
    const visible = createStudioWorkspaceRoutes('demo').filter((route) => route.visible !== false);

    expect(visible.map((route) => route.id)).toEqual([
      'projects',
      'templates',
      'project-studio',
      'project-build',
      'project-packages',
      'project-operate',
      'project-process-engine',
      'project-release',
    ]);
    expect(visible.every((route) => route.icon !== undefined)).toBe(true);
  });

  test('keeps project destinations unreachable without a project', () => {
    const projectRoutes = createStudioWorkspaceRoutes(undefined).filter(
      (route) => route.parentId === 'project-context',
    );

    expect(projectRoutes.every((route) => route.href === null && route.visible === false)).toBe(
      true,
    );
  });

  test('scopes project destinations to the open project', () => {
    const hrefs = createStudioWorkspaceRoutes('demo').map((route) => route.href);

    expect(hrefs).toContain('/projects/demo/build');
  });
});
