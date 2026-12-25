import { usePathname } from 'expo-router';
import { createElement } from 'react';

import { type AppManifest, type ScreenSpec } from '@ankhorage/contracts';
import { WorkspaceNavigator, type WorkspaceNavigatorProps } from '@ankhorage/navigator/workspace';
import {
  composeRuntimeCapabilityExecutor,
  RuntimeRendererConfigProvider,
  useManifestContext,
  useRuntimeRendererConfig,
  useRuntimeScreenOperationLoaders,
} from '@ankhorage/runtime';
import { useZoraTheme } from '@ankhorage/zora';

import { readOpenProject } from '@/features/embedded-target-application/domain/readOpenProject';

import { resolveStudioWorkspaceLoaderScreenId } from '../../domain/resolveStudioWorkspaceLoaderScreenId';
import {
  resolveStudioWorkspaceProjectId,
  resolveStudioWorkspaceRoute,
} from '../../domain/resolveStudioWorkspaceRoute';

import { createStudioWorkspaceRoutes } from './createStudioWorkspaceRoutes';
import { resolveStudioWorkspacePresentation } from './resolveStudioWorkspacePresentation';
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
  const { mode, theme } = useZoraTheme();
  const project = readOpenProject(resultSlots?.openProject);
  const loadedProjectId = resolveStudioWorkspaceProjectId(route.projectId, project?.id);

  const workspace: WorkspaceNavigatorProps = {
    activeRouteId: loadedProjectId === undefined ? 'projects' : route.activeRouteId,
    exit: route.projectId === undefined ? undefined : { href: '/', label: 'Projects' },
    presentation: resolveStudioWorkspacePresentation({ mode, theme }),
    routes: createStudioWorkspaceRoutes(loadedProjectId),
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
