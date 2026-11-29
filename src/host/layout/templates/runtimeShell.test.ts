import { expect, test } from 'bun:test';

import { getRuntimeShellImportRequirements, getRuntimeShellTsx } from './runtimeShell';

test('generates Studio Runtime composition with the Studio executor and bundled media', () => {
  const source = getRuntimeShellTsx({
    imports: '',
    includeStudio: true,
    authRuntime: true,
    runtimeModuleDeclarations: 'const APP_COMPONENT_REGISTRY = {};',
  });

  expect(source).toContain(`useStudioRuntimeCapabilityExecutor({
    setThemeMode: setMode,
  })`);
  expect(source).not.toContain('credentialResolver');
  expect(source).not.toContain('getStoredAuthSession');
  expect(source).toContain('authAdapter');
  expect(source).toContain('await auth.getSession()');
  expect(source).toContain(
    'session.ok && session.data ? session.data.accessToken.trim() : undefined',
  );
  expect(source).not.toContain('session.data?.accessToken?.trim()');
  expect(source).toContain('authorization: `Bearer ${accessToken}`');
  expect(source).toContain(
    'if (accessToken === undefined) return unavailableRuntimeApiOperation();',
  );
  expect(source).toContain('isSerializableValue(value)');
  expect(source).toContain('Trusted API broker returned a non-serializable response.');
  expect(source).toContain('const apiCapabilityExecutor = useMemo(');
  expect(source).toContain("args.capability.startsWith('api.')");
  expect(source).toContain('? apiCapabilityExecutor(args)');
  expect(source).toContain('const bundledMediaResolver = createExpoBundledMediaResolver');
  expect(source).toContain('export { bundledMediaRegistry };');
  expect(source).toContain('export const runtimeComponentRegistry = APP_COMPONENT_REGISTRY;');
  expect(source).toContain('registry: runtimeComponentRegistry');
  expect(source).toContain('resolveEventCapability: resolveZoraRuntimeEventCapability');
  expect(source).toContain('onDiagnostics: reportRuntimeDiagnostics');
  expect(getRuntimeShellImportRequirements(true, '@ankhorage/zora', true)).toContainEqual({
    source: '@ankhorage/utility/object',
    namedImports: [{ imported: 'readOwnProperty' }],
  });
  expect(source).toContain('readOwnProperty');
  expect(source).toContain('isRuntimeCapabilityId(eventType) ? eventType : undefined');
  expect(source).not.toContain('ZORA_COMPONENT_META[node.type]');
  expect(source).toContain("if (Platform.OS === 'web')");
  expect(source).toContain('globalThis.alert(`Action unavailable\\n\\n${message}`)');
  expect(source).toContain("Alert.alert('Action unavailable'");
  expect(source).toContain('<RuntimeRendererConfigProvider value={generatedRuntimeConfig}>');
  expect(source).not.toContain('useGeneratedRuntimeCapabilityExecutor');
  expect(getRuntimeShellImportRequirements(true, '@ankhorage/zora', true)).toContainEqual({
    source: '@/auth/adapter',
    namedImports: [{ imported: 'authAdapter' }],
  });
  const transpiler = new Bun.Transpiler({ loader: 'tsx' });
  expect(() => transpiler.transformSync(source)).not.toThrow();
});

test('generates standalone Runtime composition without Studio dependencies', () => {
  const source = getRuntimeShellTsx({
    imports: '',
    includeStudio: false,
    authRuntime: false,
    runtimeModuleDeclarations: 'const APP_COMPONENT_REGISTRY = {};',
  });

  expect(
    getRuntimeShellImportRequirements(false, '@ankhorage/zora/reader-free', false),
  ).toContainEqual({
    source: '@/generated/runtimeCapabilityExecutor',
    namedImports: [{ imported: 'createGeneratedRuntimeCapabilityExecutor' }],
  });
  expect(source).toContain('function useGeneratedRuntimeCapabilityExecutor()');
  expect(source).toContain('createGeneratedRuntimeCapabilityExecutor({');
  expect(source).toContain('resolveExpoRuntimeRoutePath(route, params)');
  expect(source).toContain('globalThis.alert(message);');
  expect(source).toContain('Alert.alert(message);');
  expect(source).not.toContain('@ankhorage/studio');
  expect(source).toContain('resolveEventCapability: resolveZoraRuntimeEventCapability');
  expect(source).not.toContain('export { bundledMediaRegistry };');
  expect(source).toContain('const runtimeComponentRegistry = APP_COMPONENT_REGISTRY;');
  expect(source).not.toContain('export const runtimeComponentRegistry');
  expect(source).not.toContain('credentialResolver');
  expect(source).not.toContain('authAdapter');
  expect(source).not.toContain('AuthPort');
  expect(source).not.toContain('getSession');
  expect(source).not.toContain('auth: undefined');
  expect(source).not.toContain('/api/runtime/external/');
  expect(source).not.toContain('readRuntimeApiOperationResponseAsync');
  expect(
    getRuntimeShellImportRequirements(false, '@ankhorage/zora/reader-free', false),
  ).not.toContainEqual({
    source: '@ankhorage/runtime',
    namedImports: [{ imported: 'RuntimeApiOperationTransport', typeOnly: true }],
  });
});

test('does not emit excess blank lines when no runtime module declarations are required', () => {
  const source = getRuntimeShellTsx({
    imports: "import { useMemo } from 'react';",
    includeStudio: false,
    authRuntime: true,
  });

  expect(source).toContain(
    "import { useMemo } from 'react';\n\nconst bundledMediaResolver = createExpoBundledMediaResolver",
  );
  expect(source).not.toContain("import { useMemo } from 'react';\n\n\nconst bundledMediaResolver");
});
