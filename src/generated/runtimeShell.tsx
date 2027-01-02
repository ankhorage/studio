import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { Platform, Text, View } from 'react-native';

import {
  createExpoRuntimeEventCapabilityResolver,
  createExpoRuntimeNavigationExecutor,
  createExpoRuntimeRouterAdapter,
  parseExpoRuntimeRouteParams,
  resolveExpoRuntimeRouteContext,
  resolveExpoRuntimeStatusBar,
} from '@ankhorage/expo-runtime/capability-bridge';
import { createLocalRuntimeOperationTransport } from '@ankhorage/expo-runtime/local-operation-transport';
import { ExpoRuntimeProviders } from '@ankhorage/expo-runtime/providers';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeApiCapabilityExecutor,
  ManifestProvider,
  type RuntimeApiOperationTransport,
  RuntimeRendererConfigProvider,
  type RuntimeResolveNodePropsArgs,
} from '@ankhorage/runtime';
import { createLegendStateAdapter } from '@ankhorage/state-legend';
import { createIndexedDbStore } from '@ankhorage/store';
import { useZoraTheme, ZoraProvider } from '@ankhorage/zora';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import runtimeManifest from '../ankh.manifest';

import { runtimeComponentRegistry } from './runtimeComponentRegistry';
import { useGeneratedRuntimeMapMarkerImages } from './runtimeMapMarkerImages';

const manifest = runtimeManifest;
const localRuntimeOperationTransport = createLocalRuntimeOperationTransport({
  apis: manifest.infra.apis ?? {},
  bearerToken:
    typeof process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN === 'string'
      ? process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN
      : undefined,
  host:
    typeof process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL === 'string'
      ? process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL
      : undefined,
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

type GeneratedRuntimeStatePersistenceStatus = 'failed' | 'hydrating' | 'ready' | 'unavailable';

/** Resolve the declared ordinary Store provider for selected application state. */
function createGeneratedRuntimeStateAdapter() {
  const persistence = manifest.state?.persistence;
  const reference = manifest.localStores?.consumers?.state;
  const store = reference === undefined ? undefined : manifest.localStores?.stores[reference.store];
  const provider = resolveGeneratedRuntimeStateStoreProvider(store?.providers);
  if (
    persistence === undefined ||
    persistence === false ||
    reference === undefined ||
    provider !== 'indexed-db'
  )
    return undefined;
  return createLegendStateAdapter({
    persistence: {
      key: 'state',
      paths: persistence.paths,
      store: createIndexedDbStore({
        databaseName: manifest.metadata.slug,
        storeName: reference.store,
      }),
    },
  });
}
/** Read only the provider explicitly selected for the current platform. */
function resolveGeneratedRuntimeStateStoreProvider(
  providers:
    | undefined
    | {
        readonly android?: { readonly provider: string };
        readonly ios?: { readonly provider: string };
        readonly web?: { readonly provider: string };
      },
): string | undefined {
  return Platform.OS === 'android'
    ? providers?.android?.provider
    : Platform.OS === 'ios'
      ? providers?.ios?.provider
      : Platform.OS === 'web'
        ? providers?.web?.provider
        : undefined;
}
/** Create and hydrate the selected state adapter before any state-dependent content mounts. */
function useGeneratedRuntimeStateAdapter() {
  const stateAdapter = useMemo(createGeneratedRuntimeStateAdapter, []);
  const [statePersistenceStatus, setStatePersistenceStatus] =
    useState<GeneratedRuntimeStatePersistenceStatus>(
      stateAdapter === undefined ? 'unavailable' : 'hydrating',
    );
  useEffect(() => {
    if (stateAdapter?.persistence === undefined) return;
    const subscription = stateAdapter.persistence.subscribe((status) => {
      setStatePersistenceStatus(status.state === 'ready' ? 'ready' : 'failed');
    });
    void stateAdapter.persistence
      .hydrateAsync()
      .then((result) => {
        if (!result.ok) setStatePersistenceStatus('failed');
      })
      .catch(() => setStatePersistenceStatus('failed'));
    return () => {
      void subscription.unsubscribe();
    };
  }, [stateAdapter]);
  return { stateAdapter, statePersistenceStatus };
}
/** Render explicit selected-state persistence progress and failure boundaries. */
function GeneratedRuntimeStatePersistenceBoundary({
  children,
  status,
}: {
  readonly children: ReactNode;
  readonly status: GeneratedRuntimeStatePersistenceStatus;
}) {
  if (status === 'ready') return children;
  const message =
    status === 'unavailable'
      ? 'Configured state persistence is unavailable on this platform.'
      : status === 'failed'
        ? 'Application state could not be restored.'
        : 'Restoring application state…';
  return (
    <View>
      <Text>{message}</Text>
    </View>
  );
}

/** Route declared internal operations to the explicit local host only for a local target without Auth; all other declared APIs require the authenticated broker. */
function createGeneratedRuntimeOperationTransport(
  authenticatedTransport: RuntimeApiOperationTransport | undefined,
  localInternalTransportEnabled: boolean,
): RuntimeApiOperationTransport {
  return (input) =>
    localInternalTransportEnabled && manifest.infra.apis?.[input.apiId]?.origin === 'internal'
      ? localRuntimeOperationTransport(input)
      : (authenticatedTransport?.(input) ?? createUnavailableRuntimeOperationTransport()(input));
}
/** Compose generated transport, navigation, and route context once for each shell instance. */
function useGeneratedRuntimeConfig() {
  const { stateAdapter, statePersistenceStatus } = useGeneratedRuntimeStateAdapter();
  const executeCapability = useGeneratedRuntimeCapabilityExecutor();
  const routeContext = useGeneratedRuntimeRouteContext();
  return { executeCapability, routeContext, stateAdapter, statePersistenceStatus };
}
/** Compose the declared API/Auth executor with the host navigation adapter. */
function useGeneratedRuntimeCapabilityExecutor() {
  const apiCapabilityExecutor = useMemo(
    () =>
      createRuntimeApiCapabilityExecutor({
        apis: manifest.infra.apis ?? {},
        operationTransport: createGeneratedRuntimeOperationTransport(undefined, true),
      }),
    [],
  );
  const router = useRouter();
  const routerAdapter = useMemo(() => createExpoRuntimeRouterAdapter(router), [router]);
  // The host executor takes precedence over Runtime's API executor, so it delegates everything but navigation.
  return useMemo(
    () =>
      createExpoRuntimeNavigationExecutor({
        fallback: composeRuntimeCapabilityExecutor({ apiCapabilityExecutor }),
        navigator: manifest.navigator,
        router: routerAdapter,
      }),
    [apiCapabilityExecutor, routerAdapter],
  );
}
/** Resolve the current declared route from Expo Router's pathname and search parameters. */
function useGeneratedRuntimeRouteContext() {
  const pathname = usePathname();
  const paramsKey = JSON.stringify(useGlobalSearchParams());
  const routeContext = useMemo(
    () =>
      resolveExpoRuntimeRouteContext(manifest.navigator, {
        params: parseExpoRuntimeRouteParams(paramsKey),
        pathname,
      }),
    // Keyed by the serialized params because the hook returns a fresh object per render.
    [pathname, paramsKey],
  );
  return routeContext;
}
/** Keep the native status bar readable on the theme mode ZORA currently renders. */
function GeneratedRuntimeStatusBar({ route }: { readonly route: null | string }) {
  const { mode } = useZoraTheme();
  const { hidden, style } = resolveExpoRuntimeStatusBar(
    { ...manifest, activeThemeMode: mode },
    { route },
  );
  return <StatusBar hidden={hidden} style={style} />;
}
/** Inject host-owned native artwork and web provider configuration required by published Map nodes. */
function resolveGeneratedRuntimeNodeProps(
  nativeMarkerImages: Record<string, unknown> | undefined,
  { node, props }: RuntimeResolveNodePropsArgs,
): Record<string, unknown> {
  if (node.type !== 'Map') return props;
  const styleUrl =
    typeof process.env.EXPO_PUBLIC_ANKH_MAP_WEB_STYLE_URL === 'string'
      ? process.env.EXPO_PUBLIC_ANKH_MAP_WEB_STYLE_URL.trim()
      : undefined;
  const workerUrl =
    typeof process.env.EXPO_PUBLIC_ANKH_MAP_WEB_WORKER_URL === 'string'
      ? process.env.EXPO_PUBLIC_ANKH_MAP_WEB_WORKER_URL.trim()
      : undefined;
  return {
    ...props,
    ...(nativeMarkerImages === undefined ? {} : { native: { markerImages: nativeMarkerImages } }),
    ...(styleUrl === undefined || styleUrl === '' || workerUrl === undefined || workerUrl === ''
      ? {}
      : { web: { styleUrl, workerUrl } }),
  };
}
/** Compose the Runtime contexts around the ZORA overlay host so overlay content inherits them. */
export function GeneratedRuntimeShell({ children }: { readonly children: ReactNode }) {
  const guardRevision = 0;
  const { executeCapability, routeContext, stateAdapter, statePersistenceStatus } =
    useGeneratedRuntimeConfig();
  const nativeMarkerImages = useGeneratedRuntimeMapMarkerImages();
  const runtimeConfig = useMemo(
    () => ({
      capabilityValues: { 'navigator.route': routeContext },
      componentMeta: ZORA_COMPONENT_META,
      executeCapability,
      mediaAssets: manifest.media?.assets,
      registry: runtimeComponentRegistry,
      resolveEventCapability: createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META),
      resolveNodeProps: resolveGeneratedRuntimeNodeProps.bind(undefined, nativeMarkerImages),
    }),
    [executeCapability, nativeMarkerImages, routeContext],
  );
  return (
    <GeneratedRuntimeStatePersistenceBoundary status={statePersistenceStatus}>
      <ManifestProvider manifest={manifest} stateAdapter={stateAdapter}>
        <RuntimeRendererConfigProvider value={runtimeConfig}>
          <ZoraProvider
            initialMode={manifest.activeThemeMode}
            themeConfig={manifest.themes[manifest.activeThemeId]}
          >
            <GeneratedRuntimeStatusBar route={routeContext.route} />
            <ExpoRuntimeProviders providers={[]}>
              <Fragment key={guardRevision}>{children}</Fragment>
            </ExpoRuntimeProviders>
          </ZoraProvider>
        </RuntimeRendererConfigProvider>
      </ManifestProvider>
    </GeneratedRuntimeStatePersistenceBoundary>
  );
}
