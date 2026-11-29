import type { GeneratedImportRequirement } from '../generatedImportComposer';

/*** Describe imports owned by the generated Runtime composition shell. */
export function getRuntimeShellImportRequirements(
  includeStudio: boolean,
  zoraEntrypoint: '@ankhorage/zora' | '@ankhorage/zora/reader-free',
  authRuntime: boolean,
): GeneratedImportRequirement[] {
  return [
    {
      source: '@ankhorage/contracts',
      namedImports: [
        { imported: 'AppManifest', typeOnly: true },
        { imported: 'DataSourceDiagnostic', typeOnly: true },
        ...(authRuntime
          ? [{ imported: 'BindingValue', typeOnly: true }, { imported: 'isSerializableValue' }]
          : []),
      ],
    },
    {
      source: 'react',
      namedImports: [{ imported: 'ReactNode', typeOnly: true }, { imported: 'useMemo' }],
    },
    {
      source: '@ankhorage/runtime',
      namedImports: [
        { imported: 'composeRuntimeCapabilityExecutor' },
        { imported: 'createComponentRegistry' },
        { imported: 'createRuntimeApiCapabilityExecutor' },
        { imported: 'RuntimeRendererConfigProvider' },
      ],
    },
    {
      source: zoraEntrypoint,
      namedImports: [{ imported: 'useZoraTheme' }, { imported: 'ZORA_COMPONENT_META' }],
    },
    {
      source: '@ankhorage/utility/object',
      namedImports: [{ imported: 'readOwnProperty' }],
    },
    {
      source: '@ankhorage/expo-runtime/bundled-media',
      namedImports: [{ imported: 'createExpoBundledMediaResolver' }],
    },
    {
      source: '@/generated/bundledMediaRegistry',
      namedImports: [{ imported: 'bundledMediaRegistry' }],
    },
    {
      source: '@/generated/appExtensionRegistry',
      namedImports: [
        {
          imported: 'APP_EXTENSION_COMPONENT_REGISTRY',
          local: 'GENERATED_APP_EXTENSION_COMPONENT_REGISTRY',
        },
      ],
    },
    ...(authRuntime
      ? [
          {
            source: '@ankhorage/runtime',
            namedImports: [{ imported: 'RuntimeApiOperationTransport', typeOnly: true }],
          },
          {
            source: '@ankhorage/auth',
            namedImports: [{ imported: 'AuthPort', typeOnly: true }],
          },
          { source: '@/auth/adapter', namedImports: [{ imported: 'authAdapter' }] },
        ]
      : []),
    ...(includeStudio
      ? [
          {
            source: '@ankhorage/studio/runtime',
            namedImports: [{ imported: 'useStudioRuntimeCapabilityExecutor' }],
          },
        ]
      : [
          {
            source: '@/generated/runtimeCapabilityExecutor',
            namedImports: [{ imported: 'createGeneratedRuntimeCapabilityExecutor' }],
          },
          {
            source: '@ankhorage/expo-runtime/capability-bridge',
            namedImports: [{ imported: 'resolveExpoRuntimeRoutePath' }],
          },
          {
            source: 'expo-router',
            namedImports: [{ imported: 'Href', typeOnly: true }, { imported: 'useRouter' }],
          },
        ]),
    { source: 'react-native', namedImports: [{ imported: 'Alert' }, { imported: 'Platform' }] },
  ];
}

/*** Generate Runtime capability, API, registry, media, and renderer composition for one app configuration. */
export function getRuntimeShellTsx(args: {
  readonly imports: string;
  readonly includeStudio: boolean;
  readonly authRuntime: boolean;
  readonly runtimeModuleDeclarations?: string;
}): string {
  const { imports, includeStudio, authRuntime, runtimeModuleDeclarations } = args;
  const runtimeModuleDeclarationSource = runtimeModuleDeclarations?.trim();
  const runtimeModuleDeclarationSection = runtimeModuleDeclarationSource
    ? `${runtimeModuleDeclarationSource}\n\n`
    : '';
  const runtimeApiOperationTransport = authRuntime
    ? 'const runtimeApiOperationTransport = createRuntimeApiOperationTransport(authAdapter);'
    : 'const runtimeApiOperationTransport = () => Promise.resolve(unavailableRuntimeApiOperation());';
  const brokerTransportFunctions = authRuntime
    ? `
/*** Create an authenticated broker transport that obtains a fresh AuthPort session for every operation. */
function createRuntimeApiOperationTransport(
  auth: Pick<AuthPort, 'getSession'>,
): RuntimeApiOperationTransport {
  return async ({ apiId, endpointId, input, operationId }) => {
    const accessToken = await resolveBrokerAccessTokenAsync(auth);
    if (accessToken === undefined) return unavailableRuntimeApiOperation();
    try {
      const response = await globalThis.fetch(
        \`/api/runtime/external/\${encodeURIComponent(apiId)}/\${encodeURIComponent(endpointId)}/\${encodeURIComponent(operationId)}\`,
        {
          body: JSON.stringify({ input }),
          headers: { authorization: \`Bearer \${accessToken}\`, 'content-type': 'application/json' },
          method: 'POST',
        },
      );
      if (!response.ok) return unavailableRuntimeApiOperation();

      return {
        data: await readRuntimeApiOperationResponseAsync(response),
        diagnostics: [],
        ok: true,
      };
    } catch {
      return unavailableRuntimeApiOperation();
    }
  };
}

/*** Read only a valid non-empty AuthPort access token; unavailable sessions keep broker execution fail-closed. */
async function resolveBrokerAccessTokenAsync(
  auth: Pick<AuthPort, 'getSession'>,
): Promise<string | undefined> {
  try {
    const session = await auth.getSession();
    const accessToken = session.ok && session.data ? session.data.accessToken.trim() : undefined;
    return accessToken && accessToken.length > 0 ? accessToken : undefined;
  } catch {
    return undefined;
  }
}
${readRuntimeApiOperationResponseAsyncSource()}
`
    : '';
  const brokerTransportSection = brokerTransportFunctions
    ? `\n\n${brokerTransportFunctions.trimEnd()}\n`
    : '';
  const capabilityExecutor = includeStudio
    ? `useStudioRuntimeCapabilityExecutor({
    setThemeMode: setMode,
  })`
    : 'useGeneratedRuntimeCapabilityExecutor()';
  const standaloneExecutor = includeStudio
    ? ''
    : `
function useGeneratedRuntimeCapabilityExecutor() {
  const router = useRouter();
  const { setMode } = useZoraTheme();
  const executeCapability = useMemo(
    () =>
      createGeneratedRuntimeCapabilityExecutor({
        alert: (message) => {
          if (Platform.OS === 'web') {
            globalThis.alert(message);
            return;
          }
          Alert.alert(message);
        },
        navigate: (input) => {
          const { params, route } = input as { route: string; params?: Record<string, string> };
          const { resolvedPath, unusedParams } = resolveExpoRuntimeRoutePath(route, params);
          router.navigate({ params: unusedParams, pathname: resolvedPath } as Href);
        },
        setThemeMode: (input) => setMode((input as { mode: 'dark' | 'light' }).mode),
      }),
    [router, setMode],
  );

  return { executeCapability };
}
`;
  return (
    `${imports}

${runtimeModuleDeclarationSection}${includeStudio ? 'export { bundledMediaRegistry };\n' : ''}const bundledMediaResolver = createExpoBundledMediaResolver(bundledMediaRegistry);
${includeStudio ? 'export ' : ''}const runtimeComponentRegistry = APP_COMPONENT_REGISTRY;
${runtimeApiOperationTransport}

/** Resolve the published ZORA event identity only when it satisfies Runtime's capability-ID contract. */
function resolveZoraRuntimeEventCapability({
  eventName,
  node,
}: {
  eventName: string;
  node: { type: string };
}) {
  const component = readOwnProperty<(typeof ZORA_COMPONENT_META)[string]>(
    ZORA_COMPONENT_META,
    node.type,
  );
  const event = component?.events
    ? readOwnProperty<(typeof component.events)[string]>(component.events, eventName)
    : undefined;
  const eventType = event?.eventType;
  return isRuntimeCapabilityId(eventType) ? eventType : undefined;
}

/** Validate the current Runtime capability-ID shape at the ZORA metadata boundary. */
function isRuntimeCapabilityId(value: unknown): value is \`\${string}.\${string}\` {
  return typeof value === 'string' && /^[^.]+\\.[^.]+$/u.test(value);
}

/** Present Runtime action diagnostics rather than leaving failed interactions as silent no-ops. */
function reportRuntimeDiagnostics(diagnostics: readonly DataSourceDiagnostic[]) {
  const messages = diagnostics
    .filter((diagnostic) => diagnostic.severity === 'error')
    .map((diagnostic) => diagnostic.message);
  if (messages.length === 0) return;

  const message = messages.join('\\n');
  if (Platform.OS === 'web') {
    globalThis.alert(\`Action unavailable\\n\\n\${message}\`);
    return;
  }
  Alert.alert('Action unavailable', message);
}

export function GeneratedRuntimeShell({
  children,
  runtimeManifest,
}: {
  readonly children: ReactNode;
  readonly runtimeManifest: AppManifest;
}) {${includeStudio ? '\n  const { setMode } = useZoraTheme();' : ''}
  const runtimeCapabilityExecutor = ${capabilityExecutor};
  const executeApplicationCapability = runtimeCapabilityExecutor.executeCapability;
  // Credentialed operations require a trusted host and must fail closed on the client.
  const apiCapabilityExecutor = useMemo(
    () =>
      createRuntimeApiCapabilityExecutor({
        apis: runtimeManifest.infra.apis ?? {},
        operationTransport: runtimeApiOperationTransport,
      }),
    [runtimeManifest.infra.apis],
  );
  const executeCapability = useMemo(
    () =>
      composeRuntimeCapabilityExecutor({
        apiCapabilityExecutor,
        capabilityExecutor: (args) =>
          args.capability.startsWith('api.')
            ? apiCapabilityExecutor(args)
            : executeApplicationCapability(args),
      }),
    [apiCapabilityExecutor, executeApplicationCapability],
  );
  const generatedRuntimeConfig = useMemo(
    () => ({
      executeCapability,
      registry: runtimeComponentRegistry,
      mediaAssets: runtimeManifest.media?.assets,
      onDiagnostics: reportRuntimeDiagnostics,
      resolveMediaAsset: bundledMediaResolver,
      resolveEventCapability: resolveZoraRuntimeEventCapability,
    }),
    [executeCapability, runtimeManifest.media?.assets],
  );

  return (
    <RuntimeRendererConfigProvider value={generatedRuntimeConfig}>
      {children}
    </RuntimeRendererConfigProvider>
  );
}
${brokerTransportSection}
/** Fail closed when the trusted host is unavailable or rejects a generated API operation. */
function unavailableRuntimeApiOperation() {
  return {
    diagnostics: [
      {
        code: 'adapter-error' as const,
        message: 'The API operation is unavailable.',
        severity: 'error' as const,
      },
    ],
    ok: false as const,
  };
}
${standaloneExecutor}`.trimEnd() + '\n'
  );
}

/*** Generate the broker response parser only when an authenticated broker transport can invoke it. */
function readRuntimeApiOperationResponseAsyncSource(): string {
  return `
/** Parse the host's caller-safe response without treating a malformed response as operation data. */
async function readRuntimeApiOperationResponseAsync(response: Response): Promise<BindingValue> {
  const body = await response.text();
  if (body.length === 0) return null;

  try {
    const value: unknown = JSON.parse(body);
    if (!isSerializableValue(value)) {
      throw new Error('Trusted API broker returned a non-serializable response.');
    }
    return value;
  } catch {
    throw new Error('Trusted API broker returned an invalid JSON response.');
  }
}
`;
}
