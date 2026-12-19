type StudioWorkspaceRoute = Readonly<{
  activeRouteId:
    | 'projects'
    | 'project-build'
    | 'project-operate'
    | 'project-process-engine'
    | 'project-release'
    | 'project-studio';
  projectId: string | undefined;
}>;

/*** Resolve only Studio's declared project route segments into workspace navigation state. */
export function resolveStudioWorkspaceRoute(pathname: string): StudioWorkspaceRoute {
  if (pathname === '/') return { activeRouteId: 'projects', projectId: undefined };

  const segments = pathname.split('/');
  const [rootSegment, routeSegment, projectId, chapter] = segments;
  if (rootSegment !== '' || routeSegment !== 'projects' || !projectId || segments.length > 4)
    return { activeRouteId: 'projects', projectId: undefined };

  if (segments.length === 3) return { activeRouteId: 'project-studio', projectId };
  const activeRouteId = resolveProjectChapterRouteId(chapter);
  if (activeRouteId === undefined) return { activeRouteId: 'projects', projectId: undefined };

  return { activeRouteId, projectId };
}

/*** Resolve one declared chapter path segment without treating a project identifier as a chapter. */
function resolveProjectChapterRouteId(
  chapter: string | undefined,
): StudioWorkspaceRoute['activeRouteId'] | undefined {
  if (chapter === 'build') return 'project-build';
  if (chapter === 'release') return 'project-release';
  if (chapter === 'operate') return 'project-operate';
  return chapter === 'process-engine' ? 'project-process-engine' : undefined;
}
