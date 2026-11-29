import { ExpoRuntimeProviders } from '@ankhorage/expo-runtime/providers';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeApiCapabilityExecutor,
  type RuntimeApiOperationTransport,
  RuntimeRendererConfigProvider,
} from '@ankhorage/runtime';
import { ResponsiveProvider } from '@ankhorage/surface';
import { Heading } from '@ankhorage/zora/web/heading';
import { ZoraProvider } from '@ankhorage/zora/web/runtime';
import { Screen } from '@ankhorage/zora/web/screen';
import { Text } from '@ankhorage/zora/web/text';
import type { ReactNode } from 'react';
import { useMemo } from 'react';

import runtimeManifest from '../ankh.manifest';

const runtimeComponentRegistry = { Heading, Screen, Text };

function createUnavailableRuntimeOperationTransport(): RuntimeApiOperationTransport {
  return () =>
    Promise.resolve({
      diagnostics: [
        { code: 'adapter-error', message: 'The API operation is unavailable.', severity: 'error' },
      ],
      ok: false,
    });
}

/** Generated Runtime provider shell for the canonical root manifest. */
export function GeneratedRuntimeShell({ children }: { readonly children: ReactNode }) {
  const apiCapabilityExecutor = useMemo(
    () =>
      createRuntimeApiCapabilityExecutor({
        apis: runtimeManifest.infra.apis,
        operationTransport: createUnavailableRuntimeOperationTransport(),
      }),
    [],
  );
  const executeCapability = useMemo(
    () => composeRuntimeCapabilityExecutor({ apiCapabilityExecutor }),
    [apiCapabilityExecutor],
  );
  const runtimeConfig = useMemo(
    () => ({ executeCapability, registry: runtimeComponentRegistry }),
    [executeCapability],
  );

  return (
    <ResponsiveProvider>
      <ZoraProvider>
        <ExpoRuntimeProviders providers={[]}>
          <RuntimeRendererConfigProvider value={runtimeConfig}>
            {children}
          </RuntimeRendererConfigProvider>
        </ExpoRuntimeProviders>
      </ZoraProvider>
    </ResponsiveProvider>
  );
}
