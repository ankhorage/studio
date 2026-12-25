import { usePathname } from 'expo-router';
import { use } from 'react';

import type { AppManifest, ScreenSpec } from '@ankhorage/contracts';
import type { ComponentRegistry } from '@ankhorage/runtime';
import { RuntimeRenderer, useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Text } from '@ankhorage/zora/text';

import { readOpenProject } from '@/features/embedded-target-application/domain/readOpenProject';

import {
  resolveStudioWorkspaceProjectId,
  resolveStudioWorkspaceRoute,
} from '../../domain/resolveStudioWorkspaceRoute';

import { StudioRuntimeScreenLoaderContext } from './StudioRuntimeScreenLoaderContext';

/*** Render the canonical screen result, withholding project chapter content after a failed project load. */
export function StudioRuntimeScreen({
  manifest,
  registry,
  screen,
}: {
  readonly manifest: AppManifest;
  readonly registry: ComponentRegistry;
  readonly screen: ScreenSpec;
}) {
  const { executeCapability, resultLifecycle, resultSlots, stateAdapter } =
    useRuntimeRendererConfig();
  const renderVersion = use(StudioRuntimeScreenLoaderContext);
  const route = resolveStudioWorkspaceRoute(usePathname());
  const project = readOpenProject(resultSlots?.openProject);
  const loadedProjectId = resolveStudioWorkspaceProjectId(route.projectId, project?.id);
  if (screen.id !== 'studio-workspace' && resultLifecycle?.openProject === 'error') {
    return <Text>The requested project could not be found.</Text>;
  }
  if (screen.id !== 'studio-workspace' && loadedProjectId === undefined) {
    return <Text>Loading project…</Text>;
  }
  return (
    <RuntimeRenderer
      isRoot
      dataBindings={manifest.dataBindings}
      executeCapability={executeCapability}
      key={`${screen.id}:${renderVersion}`}
      mediaAssets={manifest.media?.assets}
      node={screen.root}
      registry={registry}
      resultLifecycle={resultLifecycle}
      resultSlots={resultSlots}
      stateAdapter={stateAdapter}
    />
  );
}
