import type { WorkspaceNavigatorProps } from '@ankhorage/navigator/workspace';

/*** Project contextual routes must not be reachable from a project-free workspace page. */
export function createStudioWorkspaceRoutes(
  projectId: string | undefined,
  projectName?: string,
): WorkspaceNavigatorProps['routes'] {
  const projectHref = projectId === undefined ? null : `/projects/${projectId}`;
  /*** Describe one chapter of the open project, unreachable while no project is loaded. */
  const chapter = (id: string, label: string, icon: string, segment: string) => ({
    description: projectName,
    href: projectHref === null ? null : `${projectHref}${segment}`,
    icon: { name: icon, provider: 'Ionicons' } as const,
    id,
    label,
    parentId: 'project-context',
    visible: projectId !== undefined,
  });
  return [
    {
      href: '/',
      icon: { name: 'folder-outline', provider: 'Ionicons' },
      id: 'projects',
      label: 'Projects',
    },
    {
      href: '/',
      icon: { name: 'layers-outline', provider: 'Ionicons' },
      id: 'templates',
      label: 'Templates',
    },
    { href: null, id: 'project-context', label: 'Project', visible: false },
    chapter('project-studio', 'Workspace', 'desktop-outline', ''),
    chapter('project-build', 'Build', 'hammer-outline', '/build'),
    chapter('project-packages', 'Packages', 'cube-outline', '/packages'),
    chapter('project-operate', 'Operate', 'pulse-outline', '/operate'),
    chapter('project-process-engine', 'Process Engine', 'git-network-outline', '/process-engine'),
    chapter('project-release', 'Release', 'rocket-outline', '/release'),
  ];
}
