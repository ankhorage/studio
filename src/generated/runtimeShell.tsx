import { createExpoRuntimeEventCapabilityResolver } from '@ankhorage/expo-runtime/capability-bridge';
import { createLocalRuntimeOperationTransport } from '@ankhorage/expo-runtime/local-operation-transport';
import { ExpoRuntimeProviders } from '@ankhorage/expo-runtime/providers';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeApiCapabilityExecutor,
  type RuntimeApiOperationTransport,
  RuntimeRendererConfigProvider,
} from '@ankhorage/runtime';
import { createZoraComponentRegistry, ZoraProvider } from '@ankhorage/zora';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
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
  const executeCapability = useMemo(
    () => composeRuntimeCapabilityExecutor({ apiCapabilityExecutor }),
    [apiCapabilityExecutor],
  );
  const runtimeConfig = useMemo(
    () => ({
      executeCapability,
      mediaAssets: manifest.media?.assets,
      registry: runtimeComponentRegistry,
      resolveEventCapability,
    }),
    [executeCapability],
  );

  return (
    <ZoraProvider>
      <ExpoRuntimeProviders providers={[]}>
        <RuntimeRendererConfigProvider value={runtimeConfig}>
          {children}
        </RuntimeRendererConfigProvider>
      </ExpoRuntimeProviders>
    </ZoraProvider>
  );
}
