import { expect, test } from 'bun:test';

import {
  resolveStudioWorkspaceProjectId,
  resolveStudioWorkspaceRoute,
} from './resolveStudioWorkspaceRoute';

test.each([
  ['/', { activeRouteId: 'projects', projectId: undefined, screenId: 'studio-workspace' }],
  [
    '/projects/build',
    { activeRouteId: 'project-studio', projectId: 'build', screenId: 'studio-project' },
  ],
  [
    '/projects/release',
    { activeRouteId: 'project-studio', projectId: 'release', screenId: 'studio-project' },
  ],
  [
    '/projects/operate',
    { activeRouteId: 'project-studio', projectId: 'operate', screenId: 'studio-project' },
  ],
  [
    '/projects/process-engine',
    { activeRouteId: 'project-studio', projectId: 'process-engine', screenId: 'studio-project' },
  ],
  [
    '/projects/example/build',
    { activeRouteId: 'project-build', projectId: 'example', screenId: 'studio-build' },
  ],
  [
    '/projects/example/packages',
    { activeRouteId: 'project-packages', projectId: 'example', screenId: 'studio-packages' },
  ],
  [
    '/projects/example/release',
    { activeRouteId: 'project-release', projectId: 'example', screenId: 'studio-release' },
  ],
  [
    '/projects/example/operate',
    { activeRouteId: 'project-operate', projectId: 'example', screenId: 'studio-operate' },
  ],
  [
    '/projects/example/process-engine',
    {
      activeRouteId: 'project-process-engine',
      projectId: 'example',
      screenId: 'studio-process-engine',
    },
  ],
  ['/projects', { activeRouteId: 'projects', projectId: undefined, screenId: 'studio-workspace' }],
  [
    '/projects/example/unknown',
    { activeRouteId: 'projects', projectId: undefined, screenId: 'studio-workspace' },
  ],
  ['/build', { activeRouteId: 'projects', projectId: undefined, screenId: 'studio-workspace' }],
] as const)('resolves %s only when it is a declared Studio route', (pathname, expected) => {
  expect(resolveStudioWorkspaceRoute(pathname)).toEqual(expected);
});

test.each([
  ['example', 'example', 'example'],
  ['example', undefined, undefined],
  ['example', 'other', undefined],
  [undefined, undefined, undefined],
] as const)(
  'admits project navigation only for the exact successfully loaded project',
  (requestedProjectId, loadedProjectId, expected) => {
    expect(resolveStudioWorkspaceProjectId(requestedProjectId, loadedProjectId)).toBe(expected);
  },
);
