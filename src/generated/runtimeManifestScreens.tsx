import { RuntimeScreen } from '@ankhorage/runtime';
import { createZoraComponentRegistry } from '@ankhorage/zora';

import runtimeManifest from '../ankh.manifest';

const manifest = runtimeManifest;
const registry = createZoraComponentRegistry();

function createManifestScreen(screenId: string) {
  const screen = Object.entries(manifest.screens).find(([id]) => id === screenId)?.[1];
  if (screen === undefined) {
    throw new Error(`Generated Runtime screen binding is missing manifest screen '${screenId}'.`);
  }
  return function ManifestScreen() {
    return <RuntimeScreen manifest={manifest} registry={registry} screen={screen} />;
  };
}

export const ManifestScreen0 = createManifestScreen('studio-workspace');
