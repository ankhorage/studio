import type { WorkspaceNavigatorProps } from '@ankhorage/navigator/workspace';
import { usePathname } from 'expo-router';

import { resolveStudioWorkspaceRoute } from '../../domain/resolveStudioWorkspaceRoute';

/*** Bind Studio's canonical route manifest to Navigator's published workspace chrome. */
export function useStudioWorkspaceNavigation(): WorkspaceNavigatorProps {
  const route = resolveStudioWorkspaceRoute(usePathname());

  return {
    activeRouteId: route.activeRouteId,
    exit: route.projectId === undefined ? undefined : { href: '/', label: 'Projects' },
    routes: createWorkspaceRoutes(route.projectId),
    title: 'Studio',
  };
}

/*** Project contextual routes must not be reachable from a project-free workspace page. */
function createWorkspaceRoutes(projectId: string | undefined): WorkspaceNavigatorProps['routes'] {
  const projectHref = projectId === undefined ? null : `/projects/${projectId}`;
  return [
    { href: '/', id: 'projects', label: 'Projects' },
    { href: null, id: 'project-context', label: 'Project', visible: false },
    {
      description: 'Open Studio project workspace.',
      href: projectHref,
      id: 'project-studio',
      label: 'Studio',
      parentId: 'project-context',
      visible: projectId !== undefined,
    },
    {
      description: 'Build is not configured for this project.',
      href: projectHref === null ? null : `${projectHref}/build`,
      id: 'project-build',
      label: 'Build',
      parentId: 'project-context',
      visible: projectId !== undefined,
    },
    {
      description: 'Release is not configured for this project.',
      href: projectHref === null ? null : `${projectHref}/release`,
      id: 'project-release',
      label: 'Release',
      parentId: 'project-context',
      visible: projectId !== undefined,
    },
    {
      description: 'Operate is not configured for this project.',
      href: projectHref === null ? null : `${projectHref}/operate`,
      id: 'project-operate',
      label: 'Operate',
      parentId: 'project-context',
      visible: projectId !== undefined,
    },
    {
      description: 'Process Engine is not configured for this project.',
      href: projectHref === null ? null : `${projectHref}/process-engine`,
      id: 'project-process-engine',
      label: 'Process Engine',
      parentId: 'project-context',
      visible: projectId !== undefined,
    },
  ];
}
