import { usePathname } from 'expo-router';
import { createElement, useCallback, useState } from 'react';
import { useWindowDimensions } from 'react-native';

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
import type { StudioResultSlots } from '@/types/studioResultSlots';

import { readProjectName } from '../../domain/readProjectName';
import { resolveStudioWorkspaceLoaderScreenId } from '../../domain/resolveStudioWorkspaceLoaderScreenId';
import {
  resolveStudioWorkspaceProjectId,
  resolveStudioWorkspaceRoute,
} from '../../domain/resolveStudioWorkspaceRoute';
import { selectStudioProjectResults } from '../../domain/selectStudioProjectResults';

import { createStudioBranding } from './createStudioBranding';
import { createStudioWorkspaceRoutes } from './createStudioWorkspaceRoutes';
import { resolveStudioWorkspacePresentation } from './resolveStudioWorkspacePresentation';
import { StudioProjectResultsContext } from './StudioProjectResultsContext';
import { StudioRuntimeScreenLoaderContext } from './StudioRuntimeScreenLoaderContext';
import { useStudioWorkspaceView } from './useStudioWorkspaceView';

/** Below this width Navigator leads its compact header with the brand. */
const COMPACT_MAX_WIDTH = 768;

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
  const { resultSlots, retainProjectResults } = useRetainedProjectResults(
    route.projectId,
    loaderState,
  );
  return createElement(StudioProjectResultsContext, {
    children: createElement(StudioRuntimeScreenLoaderContext, {
      children: createElement(RuntimeRendererConfigProvider, {
        children: createElement(StudioWorkspaceNavigation, { route }),
        value: {
          executeCapability,
          resultLifecycle: loaderState.resultLifecycle,
          resultSlots,
          stateAdapter,
        },
      }),
      value: loaderState.renderVersion,
    }),
    value: retainProjectResults,
  });
}

/***
 * Keep restored and saved project results above the routed screen, so returning to a chapter does not
 * reopen the originally loaded revision. A new loader generation discards them.
 */
function useRetainedProjectResults(
  projectId: string | undefined,
  { renderVersion, resultSlots }: ReturnType<typeof useRuntimeScreenOperationLoaders>,
) {
  const [retained, setRetained] = useState<{
    readonly renderVersion: number;
    readonly resultSlots: StudioResultSlots;
  }>();
  const retainProjectResults = useCallback(
    (routedResultSlots: StudioResultSlots | undefined) => {
      const selected = selectStudioProjectResults(projectId, routedResultSlots);
      if (selected !== undefined) setRetained({ renderVersion, resultSlots: selected });
    },
    [projectId, renderVersion],
  );
  return {
    resultSlots:
      retained?.renderVersion === renderVersion
        ? { ...resultSlots, ...retained.resultSlots }
        : resultSlots,
    retainProjectResults,
  };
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

  const { width } = useWindowDimensions();
  const { view, selectView } = useStudioWorkspaceView();
  const presentation = resolveStudioWorkspacePresentation({
    compact: width < COMPACT_MAX_WIDTH,
    mode,
    theme,
  });
  const catalogRouteId = view === 'templates' ? 'templates' : 'projects';
  const activeRouteId =
    loadedProjectId === undefined || route.activeRouteId === 'projects'
      ? catalogRouteId
      : route.activeRouteId;

  const workspace: WorkspaceNavigatorProps = {
    activeRouteId,
    presentation: {
      ...presentation,
      branding: createStudioBranding(presentation.sidebar?.foreground),
    },
    routes: createStudioWorkspaceRoutes(loadedProjectId, readProjectName(resultSlots?.openProject)),
    title: 'Ankhorage Studio',
    onNavigate: selectView,
  };
  return createElement(WorkspaceNavigator, workspace);
}

/*** Resolve the canonical screen selected by Studio's declared route, failing closed when absent. */
function readScreen(manifest: AppManifest, screenId: string): ScreenSpec {
  const screen = Object.entries(manifest.screens).find(([id]) => id === screenId)?.[1];
  if (screen === undefined) throw new Error(`Studio workspace screen '${screenId}' is missing.`);
  return screen;
}
