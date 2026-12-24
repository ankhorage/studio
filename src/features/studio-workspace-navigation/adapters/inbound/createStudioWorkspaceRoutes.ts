import type { WorkspaceNavigatorProps } from '@ankhorage/navigator/workspace';

/*** Project contextual routes must not be reachable from a project-free workspace page. */
export function createStudioWorkspaceRoutes(
  projectId: string | undefined,
): WorkspaceNavigatorProps['routes'] {
  const projectHref = projectId === undefined ? null : `/projects/${projectId}`;
  return [
    {
      href: '/',
      icon: { name: 'layers-outline', provider: 'Ionicons' },
      id: 'projects',
      label: 'Projects',
    },
    { href: null, id: 'project-context', label: 'Project', visible: false },
    {
      description: 'Open Studio project workspace.',
      href: projectHref,
      icon: { name: 'create-outline', provider: 'Ionicons' },
      id: 'project-studio',
      label: 'Studio',
      parentId: 'project-context',
      visible: projectId !== undefined,
    },
    {
      description: 'Build is not configured for this project.',
      href: projectHref === null ? null : `${projectHref}/build`,
      icon: { name: 'play-outline', provider: 'Ionicons' },
      id: 'project-build',
      label: 'Build',
      parentId: 'project-context',
      visible: projectId !== undefined,
    },
    {
      description: 'Release is not configured for this project.',
      href: projectHref === null ? null : `${projectHref}/release`,
      icon: { name: 'rocket-outline', provider: 'Ionicons' },
      id: 'project-release',
      label: 'Release',
      parentId: 'project-context',
      visible: projectId !== undefined,
    },
    {
      description: 'Operate is not configured for this project.',
      href: projectHref === null ? null : `${projectHref}/operate`,
      icon: { name: 'pulse-outline', provider: 'Ionicons' },
      id: 'project-operate',
      label: 'Operate',
      parentId: 'project-context',
      visible: projectId !== undefined,
    },
    {
      description: 'Process Engine is not configured for this project.',
      href: projectHref === null ? null : `${projectHref}/process-engine`,
      icon: { name: 'git-network-outline', provider: 'Ionicons' },
      id: 'project-process-engine',
      label: 'Process Engine',
      parentId: 'project-context',
      visible: projectId !== undefined,
    },
  ];
}
