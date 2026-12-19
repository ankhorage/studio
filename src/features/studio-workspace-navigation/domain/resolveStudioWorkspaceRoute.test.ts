import { expect, test } from 'bun:test';

import { resolveStudioWorkspaceRoute } from './resolveStudioWorkspaceRoute';

test.each([
  ['/', { activeRouteId: 'projects', projectId: undefined }],
  ['/projects/build', { activeRouteId: 'project-studio', projectId: 'build' }],
  ['/projects/release', { activeRouteId: 'project-studio', projectId: 'release' }],
  ['/projects/operate', { activeRouteId: 'project-studio', projectId: 'operate' }],
  ['/projects/process-engine', { activeRouteId: 'project-studio', projectId: 'process-engine' }],
  ['/projects/example/build', { activeRouteId: 'project-build', projectId: 'example' }],
  ['/projects/example/release', { activeRouteId: 'project-release', projectId: 'example' }],
  ['/projects/example/operate', { activeRouteId: 'project-operate', projectId: 'example' }],
  [
    '/projects/example/process-engine',
    { activeRouteId: 'project-process-engine', projectId: 'example' },
  ],
  ['/projects', { activeRouteId: 'projects', projectId: undefined }],
  ['/projects/example/unknown', { activeRouteId: 'projects', projectId: undefined }],
  ['/build', { activeRouteId: 'projects', projectId: undefined }],
] as const)('resolves %s only when it is a declared Studio route', (pathname, expected) => {
  expect(resolveStudioWorkspaceRoute(pathname)).toEqual(expected);
});
