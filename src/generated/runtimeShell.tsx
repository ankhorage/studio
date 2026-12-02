import {
  createExpoRuntimeEventCapabilityResolver,
  createExpoRuntimeNavigationExecutor,
  parseExpoRuntimeRouteParams,
  resolveExpoRuntimeRouteContext,
} from '@ankhorage/expo-runtime/capability-bridge';
import { createLocalRuntimeOperationTransport } from '@ankhorage/expo-runtime/local-operation-transport';
import { ExpoRuntimeProviders } from '@ankhorage/expo-runtime/providers';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeApiCapabilityExecutor,
  createRuntimeMemoryStateAdapter,
  ManifestProvider,
  type RuntimeApiOperationTransport,
  RuntimeRendererConfigProvider,
} from '@ankhorage/runtime';
import { createZoraComponentRegistry, ZoraProvider } from '@ankhorage/zora';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useMemo } from 'react';

import runtimeManifest from '../ankh.manifest';

const manifest = runtimeManifest;
const runtimeComponentRegistry = createZoraComponentRegistry();
const resolveEventCapability = createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META);
const localRuntimeOperationTransport = createLocalRuntimeOperationTransport({
  apis: manifest.infra.apis ?? {},
  host: process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL,
});

/** Fail closed when a generated application has no configured trusted broker. */
function createUnavailableRuntimeOperationTransport(): RuntimeApiOperationTransport {
  return () =>
    Promise.resolve({
      diagnostics: [
        { code: 'adapter-error', message: 'The API operation is unavailable.', severity: 'error' },
      ],
      ok: false,
    });
}

/** Route declared internal operations to the explicit local host and external operations to an authenticated broker. */
function createGeneratedRuntimeOperationTransport(
  authenticatedTransport: RuntimeApiOperationTransport | undefined,
): RuntimeApiOperationTransport {
  return (input) =>
    manifest.infra.apis?.[input.apiId]?.origin === 'internal'
      ? localRuntimeOperationTransport(input)
      : (authenticatedTransport?.(input) ?? createUnavailableRuntimeOperationTransport()(input));
}

export function GeneratedRuntimeShell({ children }: { readonly children: ReactNode }) {
  const apiCapabilityExecutor = useMemo(
    () =>
      createRuntimeApiCapabilityExecutor({
        apis: manifest.infra.apis ?? {},
        operationTransport: createGeneratedRuntimeOperationTransport(undefined),
      }),
    [],
  );
  // One application-lifetime state store per shell instance keeps embedded scopes isolated.
  const stateAdapter = useMemo(createRuntimeMemoryStateAdapter, []);
  const router = useRouter();
  const pathname = usePathname();
  const paramsKey = JSON.stringify(useGlobalSearchParams());
  const routerAdapter = useMemo(
    () => ({
      navigate: (target: { pathname: string; params: Record<string, number | string> }) =>
        router.navigate(target),
    }),
    [router],
  );
  // The host executor takes precedence over Runtime's API executor, so it delegates everything but navigation.
  const executeCapability = useMemo(
    () =>
      createExpoRuntimeNavigationExecutor({
        fallback: composeRuntimeCapabilityExecutor({ apiCapabilityExecutor }),
        navigator: manifest.navigator,
        router: routerAdapter,
      }),
    [apiCapabilityExecutor, routerAdapter],
  );
  const routeContext = useMemo(
    () =>
      resolveExpoRuntimeRouteContext(manifest.navigator, {
        params: parseExpoRuntimeRouteParams(paramsKey),
        pathname,
      }),
    // Keyed by the serialized params because the hook returns a fresh object per render.
    [pathname, paramsKey],
  );
  const runtimeConfig = useMemo(
    () => ({
      capabilityValues: { 'navigator.route': routeContext },
      executeCapability,
      mediaAssets: manifest.media?.assets,
      registry: runtimeComponentRegistry,
      resolveEventCapability,
    }),
    [executeCapability, routeContext],
  );

  return (
    <ZoraProvider
      mode={manifest.activeThemeMode}
      themeConfig={manifest.themes[manifest.activeThemeId]}
    >
      <ExpoRuntimeProviders providers={[]}>
        <ManifestProvider manifest={manifest} stateAdapter={stateAdapter}>
          <RuntimeRendererConfigProvider value={runtimeConfig}>
            {children}
          </RuntimeRendererConfigProvider>
        </ManifestProvider>
      </ExpoRuntimeProviders>
    </ZoraProvider>
  );
}
