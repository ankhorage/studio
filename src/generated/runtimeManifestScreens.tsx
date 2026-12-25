import type { AppManifest } from '@ankhorage/contracts';

import { StudioRuntimeScreen } from '@/features/studio-workspace-navigation/adapters/inbound/StudioRuntimeScreen';

import runtimeManifest from '../ankh.manifest';

import { runtimeComponentRegistry } from './runtimeComponentRegistry';

const manifest: AppManifest = runtimeManifest;

function createManifestScreen(screenId: string) {
  const screen = Object.entries(manifest.screens).find(([id]) => id === screenId)?.[1];
  if (screen === undefined) {
    throw new Error(`Generated Runtime screen binding is missing manifest screen '${screenId}'.`);
  }
  return function ManifestScreen() {
    return (
      <StudioRuntimeScreen
        manifest={manifest}
        registry={runtimeComponentRegistry}
        screen={screen}
      />
    );
  };
}

export const ManifestScreen0 = createManifestScreen('studio-build');
export const ManifestScreen1 = createManifestScreen('studio-operate');
export const ManifestScreen2 = createManifestScreen('studio-process-engine');
export const ManifestScreen3 = createManifestScreen('studio-project');
export const ManifestScreen4 = createManifestScreen('studio-release');
export const ManifestScreen5 = createManifestScreen('studio-workspace');
