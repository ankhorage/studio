import type { AppManifest } from '@ankhorage/contracts';
import { RuntimeScreen } from '@ankhorage/runtime';

import { createStudioComponentRegistry } from '@/features/embedded-target-application/composition/createStudioComponentRegistry';

import runtimeManifest from '../ankh.manifest';

const manifest: AppManifest = runtimeManifest;
const registry = createStudioComponentRegistry();

function createManifestScreen(screenId: string) {
  const screen = Object.entries(manifest.screens).find(([id]) => id === screenId)?.[1];
  if (screen === undefined) {
    throw new Error(`Generated Runtime screen binding is missing manifest screen '${screenId}'.`);
  }
  return function ManifestScreen() {
    return <RuntimeScreen manifest={manifest} registry={registry} screen={screen} />;
  };
}

export const ManifestScreen0 = createManifestScreen('studio-project');
export const ManifestScreen1 = createManifestScreen('studio-workspace');
