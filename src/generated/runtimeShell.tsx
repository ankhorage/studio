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
  createRuntimeMemoryStateAdapter,
  ManifestProvider,
  type RuntimeApiOperationTransport,
  RuntimeRendererConfigProvider,
  type RuntimeResolveNodePropsArgs,
} from '@ankhorage/runtime';
import { ZoraProvider } from '@ankhorage/zora';
import { Button, ButtonGroup } from '@ankhorage/zora/button';
import { Card } from '@ankhorage/zora/card';
import { Screen } from '@ankhorage/zora/layout';
import { MasterDetail } from '@ankhorage/zora/master-detail';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import { createZoraComponentRegistry } from '@ankhorage/zora/registry';
import { Heading, Text } from '@ankhorage/zora/text';
import { TextInput } from '@ankhorage/zora/text-input';
import { View } from '@ankhorage/zora/view';
import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { EmbeddedTargetApplication as GeneratedApplicationComponent0 } from '@/features/embedded-target-application/adapters/inbound/EmbeddedTargetApplication';
import { StudioProjectContext as GeneratedApplicationComponent1 } from '@/features/studio-workspace-navigation/adapters/inbound/StudioProjectContext';

import runtimeManifest from '../ankh.manifest';

const manifest = runtimeManifest;
const runtimeComponentRegistry = createZoraComponentRegistry({
  Button,
  ButtonGroup,
  Card,
  Screen,
  MasterDetail,
  Heading,
  Text,
  TextInput,
  View,
  EmbeddedTargetApplication: GeneratedApplicationComponent0,
  StudioProjectContext: GeneratedApplicationComponent1,
});
const resolveEventCapability = createExpoRuntimeEventCapabilityResolver(ZORA_COMPONENT_META);
const localRuntimeOperationTransport = createLocalRuntimeOperationTransport({
  apis: manifest.infra.apis ?? {},
  bearerToken: process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_BEARER_TOKEN,
  host: process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL,
});
/** Fail closed when a generated application has no configured trusted broker. */
function createUnavailableRuntimeOperationTransport(): RuntimeApiOperationTransport {
  return () =>
    Promise.resolve({
      diagnostics: [
        {
          code: 'adapter-error',
          message: 'The API operation is unavailable.',
          severity: 'error',
        },
      ],
      ok: false,
    });
}

/** Route declared internal operations to the explicit local host only for the local target; all other declared APIs require the authenticated broker. */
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
  const stateAdapter = useMemo(createRuntimeMemoryStateAdapter, []);
  const executeCapability = useGeneratedRuntimeCapabilityExecutor();
  const routeContext = useGeneratedRuntimeRouteContext();
  return { executeCapability, routeContext, stateAdapter };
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
/** Inject the host-owned web provider configuration required by published Map nodes. */
function resolveGeneratedRuntimeNodeProps({
  node,
  props,
}: RuntimeResolveNodePropsArgs): Record<string, unknown> {
  if (node.type !== 'Map') return props;

  const styleUrl = process.env.EXPO_PUBLIC_ANKH_MAP_WEB_STYLE_URL?.trim();
  const workerUrl = process.env.EXPO_PUBLIC_ANKH_MAP_WEB_WORKER_URL?.trim();
  if (styleUrl === undefined || styleUrl === '' || workerUrl === undefined || workerUrl === '') {
    return props;
  }

  return { ...props, web: { styleUrl, workerUrl } };
}
/** Apply the manifest status bar for the active route; expo-status-bar renders nothing on web. */
function GeneratedRuntimeStatusBar({ route }: { readonly route: null | string }) {
  const systemColorScheme = useColorScheme();
  const { hidden, style } = resolveExpoRuntimeStatusBar(manifest, {
    route,
    systemColorScheme,
  });
  return <StatusBar hidden={hidden} style={style} />;
}
/** Render the generated Runtime providers around the application content. */
export function GeneratedRuntimeShell({ children }: { readonly children: ReactNode }) {
  const { executeCapability, routeContext, stateAdapter } = useGeneratedRuntimeConfig();
  const runtimeConfig = useMemo(
    () => ({
      capabilityValues: { 'navigator.route': routeContext },
      componentMeta: ZORA_COMPONENT_META,
      executeCapability,
      mediaAssets: manifest.media?.assets,
      registry: runtimeComponentRegistry,
      resolveEventCapability,
      resolveNodeProps: resolveGeneratedRuntimeNodeProps,
    }),
    [executeCapability, routeContext],
  );
  return (
    <ZoraProvider
      mode={manifest.activeThemeMode}
      themeConfig={manifest.themes[manifest.activeThemeId]}
    >
      <GeneratedRuntimeStatusBar route={routeContext.route} />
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
