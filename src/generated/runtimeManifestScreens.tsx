import { useRouter } from 'expo-router';
import { type ReactNode, useLayoutEffect, useMemo, useRef } from 'react';

import type { AppManifest } from '@ankhorage/contracts';
import {
  createExpoRuntimeNavigationExecutor,
  createExpoRuntimeRouterAdapter,
} from '@ankhorage/expo-runtime/capability-bridge';
import { useNavigatorBack } from '@ankhorage/navigator/master-detail';
import {
  type RuntimeCapabilityExecutor,
  RuntimeRendererConfigProvider,
  useRuntimeRendererConfig,
} from '@ankhorage/runtime';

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
      <GeneratedScreenNavigation>
        <StudioRuntimeScreen
          manifest={manifest}
          registry={runtimeComponentRegistry}
          screen={screen}
        />
      </GeneratedScreenNavigation>
    );
  };
}

/** Give one screen its own back availability and make `navigator.back` perform that same back. */
function GeneratedScreenNavigation({ children }: { readonly children: ReactNode }) {
  const { capabilityValues, executeCapability } = useRuntimeRendererConfig();
  const navigatorBack = useNavigatorBack();
  const latestBack = useRef(navigatorBack);
  useLayoutEffect(() => {
    latestBack.current = navigatorBack;
  });
  const router = useRouter();
  // The executor is composed per action, so the latest back ref is never handed out during render.
  const screenExecutor = useMemo<RuntimeCapabilityExecutor | undefined>(
    () =>
      executeCapability === undefined
        ? undefined
        : (args) =>
            createExpoRuntimeNavigationExecutor({
              fallback: executeCapability,
              navigator: manifest.navigator,
              router: {
                ...createExpoRuntimeRouterAdapter(router),
                back: () => latestBack.current.back(),
                canGoBack: () => latestBack.current.canGoBack,
              },
            })(args),
    [executeCapability, router],
  );
  const route = capabilityValues?.['navigator.route'];
  const screenValues = useMemo(
    () => ({
      'navigator.route': Object.assign({}, route, { canGoBack: navigatorBack.canGoBack }),
    }),
    [route, navigatorBack.canGoBack],
  );
  return (
    <RuntimeRendererConfigProvider
      value={{ capabilityValues: screenValues, executeCapability: screenExecutor }}
    >
      {children}
    </RuntimeRendererConfigProvider>
  );
}

export const ManifestScreen0 = createManifestScreen('studio-build');
export const ManifestScreen1 = createManifestScreen('studio-operate');
export const ManifestScreen2 = createManifestScreen('studio-packages');
export const ManifestScreen3 = createManifestScreen('studio-process-engine');
export const ManifestScreen4 = createManifestScreen('studio-project');
export const ManifestScreen5 = createManifestScreen('studio-release');
export const ManifestScreen6 = createManifestScreen('studio-workspace');
