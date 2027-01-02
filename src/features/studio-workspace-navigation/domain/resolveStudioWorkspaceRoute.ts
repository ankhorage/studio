type StudioWorkspaceRoute = Readonly<{
  activeRouteId:
    | 'project-build'
    | 'project-operate'
    | 'project-packages'
    | 'project-process-engine'
    | 'project-release'
    | 'project-studio'
    | 'projects';
  projectId: string | undefined;
  screenId:
    | 'studio-build'
    | 'studio-operate'
    | 'studio-packages'
    | 'studio-process-engine'
    | 'studio-project'
    | 'studio-release'
    | 'studio-workspace';
}>;

/*** Resolve only Studio's declared project route segments into workspace navigation state. */
export function resolveStudioWorkspaceRoute(pathname: string): StudioWorkspaceRoute {
  if (pathname === '/') return workspaceRoute();

  const segments = pathname.split('/');
  const [rootSegment, routeSegment, projectId, chapter] = segments;
  if (rootSegment !== '' || routeSegment !== 'projects' || !projectId || segments.length > 4)
    return workspaceRoute();

  if (segments.length === 3)
    return { activeRouteId: 'project-studio', projectId, screenId: 'studio-project' };
  const activeRouteId = resolveProjectChapterRouteId(chapter);
  if (activeRouteId === undefined) return workspaceRoute();

  return { activeRouteId, projectId, screenId: resolveStudioWorkspaceScreenId(activeRouteId) };
}

/*** Admit a project route into contextual navigation only when its canonical loader resolved that exact project. */
export function resolveStudioWorkspaceProjectId(
  requestedProjectId: string | undefined,
  loadedProjectId: string | undefined,
): string | undefined {
  return requestedProjectId === loadedProjectId ? requestedProjectId : undefined;
}

/*** Return the project-free workspace screen for undeclared routes. */
function workspaceRoute(): StudioWorkspaceRoute {
  return { activeRouteId: 'projects', projectId: undefined, screenId: 'studio-workspace' };
}

/*** Map each declared workspace chapter to its canonical manifest screen. */
function resolveStudioWorkspaceScreenId(
  routeId: StudioWorkspaceRoute['activeRouteId'],
): StudioWorkspaceRoute['screenId'] {
  if (routeId === 'projects') return 'studio-workspace';
  if (routeId === 'project-studio') return 'studio-project';
  if (routeId === 'project-build') return 'studio-build';
  if (routeId === 'project-release') return 'studio-release';
  if (routeId === 'project-operate') return 'studio-operate';
  if (routeId === 'project-packages') return 'studio-packages';
  return 'studio-process-engine';
}

/*** Resolve one declared chapter path segment without treating a project identifier as a chapter. */
function resolveProjectChapterRouteId(
  chapter: string | undefined,
): StudioWorkspaceRoute['activeRouteId'] | undefined {
  if (chapter === 'build') return 'project-build';
  if (chapter === 'release') return 'project-release';
  if (chapter === 'operate') return 'project-operate';
  if (chapter === 'packages') return 'project-packages';
  return chapter === 'process-engine' ? 'project-process-engine' : undefined;
}
