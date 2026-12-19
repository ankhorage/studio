import { type AppManifest, type ScreenSpec } from '@ankhorage/contracts';
import { WorkspaceNavigator, type WorkspaceNavigatorProps } from '@ankhorage/navigator/workspace';
import {
  composeRuntimeCapabilityExecutor,
  RuntimeRendererConfigProvider,
  useManifestContext,
  useRuntimeRendererConfig,
  useRuntimeScreenOperationLoaders,
} from '@ankhorage/runtime';
import { usePathname } from 'expo-router';
import { createElement } from 'react';

import { readOpenProject } from '@/features/embedded-target-application/domain/readOpenProject';

import { resolveStudioWorkspaceLoaderScreenId } from '../../domain/resolveStudioWorkspaceLoaderScreenId';
import {
  resolveStudioWorkspaceProjectId,
  resolveStudioWorkspaceRoute,
} from '../../domain/resolveStudioWorkspaceRoute';
import { StudioRuntimeScreenLoaderContext } from './StudioRuntimeScreenLoaderContext';

/*** Bind Studio's canonical route manifest to Navigator's published workspace chrome. */
export function StudioWorkspaceRuntimeProvider() {
  const route = resolveStudioWorkspaceRoute(usePathname());
  const { manifest, stateAdapter } = useManifestContext();
  const runtimeConfig = useRuntimeRendererConfig();
  const screen = readScreen(
    manifest,
    resolveStudioWorkspaceLoaderScreenId({ projectId: route.projectId, screenId: route.screenId }),
  );
  const executeCapability = composeRuntimeCapabilityExecutor({
    capabilityExecutor: runtimeConfig.executeCapability,
    flowPort: runtimeConfig.flowPort,
    stateAdapter,
  });
  const loaderState = useRuntimeScreenOperationLoaders({
    bindingContext: runtimeConfig.bindingContext,
    capabilityValues: runtimeConfig.capabilityValues,
    executeCapability,
    onDiagnostics: runtimeConfig.onDiagnostics,
    resultSlots: runtimeConfig.resultSlots,
    screen,
    stateAdapter,
  });
  return createElement(StudioRuntimeScreenLoaderContext, {
    children: createElement(RuntimeRendererConfigProvider, {
      children: createElement(StudioWorkspaceNavigation, { route }),
      value: {
        executeCapability,
        resultLifecycle: loaderState.resultLifecycle,
        resultSlots: loaderState.resultSlots,
        stateAdapter,
      },
    }),
    value: loaderState.renderVersion,
  });
}

/*** Render the published Navigator only after the active project's canonical loader has succeeded. */
function StudioWorkspaceNavigation({
  route,
}: {
  readonly route: ReturnType<typeof resolveStudioWorkspaceRoute>;
}) {
  const { resultSlots } = useRuntimeRendererConfig();
  const project = readOpenProject(resultSlots?.openProject);
  const loadedProjectId = resolveStudioWorkspaceProjectId(route.projectId, project?.id);

  const workspace: WorkspaceNavigatorProps = {
    activeRouteId: loadedProjectId === undefined ? 'projects' : route.activeRouteId,
    exit: route.projectId === undefined ? undefined : { href: '/', label: 'Projects' },
    routes: createWorkspaceRoutes(loadedProjectId),
    title: 'Studio',
  };
  return createElement(WorkspaceNavigator, workspace);
}

/*** Resolve the canonical screen selected by Studio's declared route, failing closed when absent. */
function readScreen(manifest: AppManifest, screenId: string): ScreenSpec {
  const screen = Object.entries(manifest.screens).find(([id]) => id === screenId)?.[1];
  if (screen === undefined) throw new Error(`Studio workspace screen '${screenId}' is missing.`);
  return screen;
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
