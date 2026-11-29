import { readFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { AppManifest, UiNode } from '@ankhorage/contracts';
import { describe, expect, test } from 'bun:test';

import { GeneratedAppFileGenerator } from './layoutGenerator';

function createManifest(): AppManifest {
  return {
    metadata: {
      name: 'Demo',
      slug: 'demo',
      version: '1.0.0',
      category: 'developer_tools',
      themeId: 'default',
    },
    settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
    deploy: { targets: { web: { enabled: true } } },
    infra: {
      environments: {
        local: {
          deployment: {
            compute: { provider: 'local' },
            runtime: { provider: 'minikube' },
          },
        },
      },
      modules: {},
    },
    navigator: {
      type: 'stack',
      initialRouteName: 'index',
      routes: [{ name: 'index', screenId: 'index' }],
    },
    screens: {
      index: {
        id: 'index',
        name: 'Index',
        root: { id: 'root', type: 'Page' },
      },
    },
    themes: {
      default: {
        id: 'default',
        name: 'Default',
        light: { primaryColor: '#3366ff', harmony: 'analogous' },
        dark: { primaryColor: '#6699ff', harmony: 'analogous' },
      },
    },
    activeThemeId: 'default',
  };
}

function createOAuthManifest(): AppManifest {
  return {
    ...createManifest(),
    infra: {
      environments: {
        local: {
          deployment: {
            compute: { provider: 'local' },
            runtime: { provider: 'minikube' },
          },
          auth: {
            scope: 'global',
            provider: 'supabase',
            flow: {
              signInRoute: 'sign-in',
              signUpRoute: 'sign-up',
              signOutRoute: 'sign-out',
              postSignInRoute: 'dashboard',
              unauthorizedRoute: 'sign-in',
            },
            signIn: { identifiers: ['email'] },
            signUp: { requiredFields: ['email', 'password'] },
            oauth: {
              enabled: true,
              callbackRoute: 'auth/callback',
              providers: [
                {
                  id: 'google',
                  label: 'Continue with Google',
                  enabled: true,
                  scopes: ['openid', 'email', 'profile'],
                  queryParams: { prompt: 'select_account' },
                  credentialsRef: 'sentinel-phase3-secret-do-not-leak',
                },
              ],
            },
          },
        },
      },
      modules: {},
    },
    navigator: {
      type: 'stack',
      initialRouteName: 'dashboard',
      routes: [{ name: 'dashboard', screenId: 'index' }],
    },
  };
}

function createScrollableScreenRoot(): UiNode {
  return {
    id: 'root',
    type: 'Screen',
    props: {
      scroll: true,
      width: 'wide',
    },
    children: [
      {
        id: 'runtime-section',
        type: 'ScreenSection',
        props: {
          title: 'Scrollable Runtime Screen',
          description: 'Rendered through the generated-app runtime path.',
        },
        children: Array.from({ length: 12 }, (_, index) => ({
          id: `runtime-row-${index}`,
          type: 'Text',
          props: {
            children: `Runtime row ${index + 1}`,
          },
        })),
      },
    ],
  };
}

function getGeneratedAuthAdapter(manifest: AppManifest): string {
  return (
    new GeneratedAppFileGenerator()
      .generateFiles('/tmp/demo', manifest, [], { includeStudio: false })
      .find((file) => file.path === 'src/auth/adapter.ts')?.content ?? ''
  );
}

describe('GeneratedAppFileGenerator', () => {
  test('requires canonical target state for current generation', () => {
    const manifest = createManifest();
    const { deploy: _deploy, ...targetlessManifest } = manifest;

    expect(() =>
      new GeneratedAppFileGenerator().generateFiles('/tmp/demo', targetlessManifest, []),
    ).toThrow("Project 'demo' is missing canonical deploy.targets generation state.");
  });

  test('emits immutable trusted-host scope metadata for standalone generated apps', () => {
    const files = new GeneratedAppFileGenerator().generateFiles('/tmp/demo', createManifest(), [], {
      includeStudio: false,
    });
    const hostConfig = files.find(
      (file) => file.path === 'src/generated/trustedExternalApiHost.ts',
    );
    expect(hostConfig?.content).toContain("projectId: 'demo'");
    expect(hostConfig?.content).not.toContain('request');
  });

  test('generates canonical Studio admin route anchors', () => {
    const files = new GeneratedAppFileGenerator().generateFiles('/tmp/demo', createManifest(), []);
    const paths = files.map((file) => file.path).sort();

    expect(paths).toContain('src/app/ankh/_layout.tsx');
    expect(paths).toContain('src/app/ankh/index.tsx');
    expect(paths).toContain('src/app/ankh/screens/index.tsx');
    expect(paths).toContain('src/app/ankh/screens/[screenId].tsx');
    expect(paths).toContain('src/app/ankh/modules/index.tsx');
    expect(paths).toContain('src/app/ankh/modules/[moduleId].tsx');
    expect(paths).toContain('src/app/ankh/apis/index.tsx');
    expect(paths).toContain('src/app/ankh/apis/catalog.tsx');
    expect(paths).toContain('src/app/ankh/apis/operations.tsx');
    expect(paths).toContain('src/app/ankh/auth/index.tsx');
    expect(paths).toContain('src/app/ankh/auth/providers.tsx');
    expect(paths).toContain('src/app/ankh/auth/routes.tsx');
    expect(paths).toContain('src/app/ankh/auth/profile.tsx');
    expect(paths).toContain('src/app/ankh/secrets.tsx');
    expect(paths).toContain('src/app/ankh/deploy.tsx');
    expect(paths).toContain('src/app/ankh/bindings/[nodeId].tsx');
    expect(paths).toContain('src/app/ankh/properties/[nodeId].tsx');
    expect(paths).toContain('src/app/ankh/theme/index.tsx');
    expect(paths).toContain('src/app/ankh/theme/colors.tsx');
    expect(paths).toContain('src/app/ankh/theme/typography.tsx');
    expect(paths).toContain('src/app/ankh/theme/spacing.tsx');
    expect(paths).toContain('src/app/ankh/theme/radii.tsx');
    expect(paths).toContain('src/app/ankh/theme/shadows.tsx');
    expect(paths).toContain('src/app/ankh/theme/components/[recipeName].tsx');
    expect(paths).toContain('src/app/ankh/theme/patterns/[recipeName].tsx');

    const adminSources = files
      .filter((file) => file.path.startsWith('src/app/ankh/') && file.path.endsWith('.tsx'))
      .map((file) => file.content)
      .join('\n');

    expect(adminSources).not.toContain('AnkhAdminShell');
    expect(adminSources).toContain('return <Redirect href="/" />;');
    expect(adminSources).toContain('AnkhAdminPage');
    expect(adminSources).toContain('routeId="auth-providers"');
    expect(adminSources).toContain('routeId="screens"');
    expect(adminSources).toContain('routeId="screen-detail"');
    expect(adminSources).toContain('routeId="modules"');
    expect(adminSources).toContain('routeId="module-detail"');
    expect(adminSources).toContain('routeId="api-catalog"');
    expect(adminSources).toContain('routeId="deploy"');
    expect(adminSources).not.toContain('return null;');
  });

  test('generates auth-protected and production-gated Studio admin routes', () => {
    const files = new GeneratedAppFileGenerator().generateFiles(
      '/tmp/demo',
      createOAuthManifest(),
      [],
      {
        includeStudio: true,
      },
    );
    const rootLayout = files.find((file) => file.path === 'src/app/_layout.tsx')?.content ?? '';
    const studioShell =
      files.find((file) => file.path === 'src/generated/studioShell.tsx')?.content ?? '';
    const adminLayout = files.find((file) => file.path === 'src/app/ankh/_layout.tsx')?.content;
    const adminNativePage = files.find(
      (file) => file.path === 'src/app/ankh/auth/providers.tsx',
    )?.content;
    const adminWebPage = files.find(
      (file) => file.path === 'src/app/ankh/auth/providers.web.tsx',
    )?.content;

    expect(rootLayout).toContain('<Stack.Screen key="ankh" name="ankh" />');
    expect(rootLayout).toContain('<Stack.Protected guard={canAccessStudioAdmin}>');
    expect(rootLayout).toContain("if (authState === 'pending') {");
    expect(rootLayout).toContain(
      'activePathname={isStudioAdminPath(appPathname) ? undefined : appPathname}',
    );
    expect(rootLayout).toContain('useGeneratedAuthNavigation();');
    expect(rootLayout).not.toContain('isRouteGuardDisabled');
    expect(rootLayout).not.toContain('useGlobalSearchParams');
    expect(studioShell).toContain('resolveStudioLastNonAdminLocation');
    expect(rootLayout).toContain('!isStudioAdminPath(appPathname) &&');
    expect(adminLayout).toContain("import { Redirect, Slot } from 'expo-router';");
    expect(adminLayout).toContain("import { lazy, Suspense } from 'react';");
    expect(adminLayout).toContain('<Suspense fallback={<Slot />}>');
    expect(adminLayout).toContain("import('@ankhorage/navigator/workspace')");
    expect(adminLayout).toContain("import('@ankhorage/studio')");
    expect(adminLayout).toContain('<StudioAdminWorkspace />');
    expect(adminLayout).not.toContain("from '@ankhorage/navigator/workspace'");
    expect(adminLayout).not.toContain(
      "from '@ankhorage/studio/administration/StudioAdminAccessGate'",
    );
    expect(adminLayout).not.toContain(
      "from '@ankhorage/studio/administration/useStudioAdminWorkspace'",
    );
    expect(adminLayout).not.toContain('AnkhAdminShell');
    expect(adminNativePage).toContain('<Redirect href="/" />');
    expect(adminNativePage).not.toContain('AnkhAdminPage');
    expect(adminWebPage).toContain('if (!__DEV__)');
    expect(adminWebPage).toContain('<Redirect href="/" />');
    expect(adminWebPage).toContain("import { lazy, Suspense } from 'react';");
    expect(adminWebPage).toContain("await import('@ankhorage/studio')");
    expect(adminWebPage).toContain('<AnkhAdminPage routeId="auth-providers" />');
    expect(adminWebPage).not.toContain("from '@ankhorage/studio/administration/AnkhAdminPage'");
    expect(rootLayout).toContain("from '@ankhorage/studio/core/StudioProvider'");
    expect(rootLayout).toContain("from '@ankhorage/studio/ui/AnkhStudio'");
    expect(rootLayout).toContain("from '@/generated/studioShell'");
    expect(rootLayout).not.toContain("from '@ankhorage/studio';");
    expect(adminLayout).toContain("import('@ankhorage/studio')");
    expect(adminWebPage).toContain("import('@ankhorage/studio')");
  });

  test('keeps generated Studio imports backed by public package exports', () => {
    const files = new GeneratedAppFileGenerator().generateFiles(
      '/tmp/demo',
      createOAuthManifest(),
      [],
      { includeStudio: true },
    );
    const generatedSource = files.map((file) => file.content).join('\n');
    const packageJson = JSON.parse(
      readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../../package.json'), {
        encoding: 'utf8',
      }),
    ) as {
      readonly exports?: Readonly<Record<string, unknown>>;
    };
    const packageExports = packageJson.exports ?? {};
    const requiredStudioExports = [
      ...new Set(
        [
          ...generatedSource.matchAll(/(?:from\s+|import\()'(@ankhorage\/studio(?:\/[^']+)?)'/gu),
        ].flatMap((match) => {
          const [, specifier] = match;
          if (!specifier) return [];
          return [
            specifier === '@ankhorage/studio'
              ? '.'
              : `.${specifier.slice('@ankhorage/studio'.length)}`,
          ];
        }),
      ),
    ];

    expect(requiredStudioExports).toContain('.');
    expect(requiredStudioExports).not.toContain('./administration/AnkhAdminPage');
    expect(requiredStudioExports).not.toContain('./administration/StudioAdminAccessGate');
    expect(requiredStudioExports).not.toContain('./administration/useStudioAdminWorkspace');
    expect(requiredStudioExports.filter((subpath) => !(subpath in packageExports))).toEqual([]);
  });

  test('composes one React import for generated Auth plus Studio root layouts', () => {
    const files = new GeneratedAppFileGenerator().generateFiles(
      '/tmp/demo',
      createOAuthManifest(),
      [],
      { includeStudio: true },
    );
    const rootLayout = files.find((file) => file.path === 'src/app/_layout.tsx')?.content ?? '';
    const reactImports = rootLayout.match(/^import .* from 'react';$/gmu) ?? [];

    expect(reactImports).toHaveLength(1);
    expect(reactImports[0]).toContain('useEffect');
    expect(reactImports[0]).not.toContain('useState');
    expect(reactImports[0]).toContain('type ReactNode');
    expect(reactImports[0]?.match(/\buseEffect\b/gu)?.length).toBe(1);
  });

  test('generates an index screen when an authored nested route owns the public root path', () => {
    const manifest = createOAuthManifest();
    const { auth } = manifest.infra.environments.local;
    if (!auth?.flow) throw new Error('Test manifest is missing auth flow configuration.');
    auth.flow.postSignInRoute = '/';
    manifest.navigator = {
      type: 'stack',
      initialRouteName: '(tabs)',
      routes: [
        {
          name: '(tabs)',
          navigator: {
            type: 'tabs',
            implementation: 'headless',
            presentation: 'bottom',
            initialRouteName: 'friends',
            routes: [{ name: 'friends', path: '/', screenId: 'index' }],
          },
        },
      ],
    };

    const files = new GeneratedAppFileGenerator().generateFiles('/tmp/demo', manifest, [], {
      includeStudio: true,
    });
    const paths = files.map((file) => file.path);

    expect(paths).toContain('src/app/(app)/(tabs)/index.tsx');
    expect(paths).not.toContain('src/app/(app)/(tabs)/friends.tsx');
  });

  test('projects nested public paths into route files while retaining route-group ownership', () => {
    const baseManifest = createManifest();
    const navigator: AppManifest['navigator'] = {
      type: 'stack',
      routes: [
        {
          name: '(tabs)',
          navigator: {
            type: 'tabs',
            implementation: 'headless',
            presentation: 'bottom',
            routes: [
              {
                name: '(train)',
                path: '/training-setup',
                navigator: {
                  type: 'stack',
                  routes: [
                    {
                      name: 'training-setup',
                      path: '/training-setup',
                      screenId: 'training-setup',
                    },
                    {
                      name: 'training-table-size',
                      path: '/training-setup/table',
                      screenId: 'training-table-size',
                    },
                    {
                      name: 'training-street',
                      path: '/training-setup/street',
                      screenId: 'training-street',
                    },
                    {
                      name: 'training-difficulty',
                      path: '/training-setup/difficulty',
                      screenId: 'training-difficulty',
                    },
                    {
                      name: '[...segments]',
                      path: '/training-setup/[...segments]',
                      screenId: 'training-catch-all',
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
    };
    const screenIds = [
      'training-setup',
      'training-table-size',
      'training-street',
      'training-difficulty',
      'training-catch-all',
    ] as const;
    const manifest: AppManifest = {
      ...baseManifest,
      navigator,
      screens: {
        ...baseManifest.screens,
        ...Object.fromEntries(
          screenIds.map((screenId) => [
            screenId,
            { id: screenId, name: screenId, root: { id: `${screenId}-root`, type: 'Screen' } },
          ]),
        ),
      },
    };

    const files = new GeneratedAppFileGenerator().generateFiles('/tmp/demo', manifest, [], {
      includeStudio: false,
    });
    const paths = files.map((file) => file.path);

    expect(paths).toContain('src/app/(app)/(tabs)/(train)/training-setup/index.tsx');
    expect(paths).toContain('src/app/(app)/(tabs)/(train)/training-setup/table.tsx');
    expect(paths).toContain('src/app/(app)/(tabs)/(train)/training-setup/street.tsx');
    expect(paths).toContain('src/app/(app)/(tabs)/(train)/training-setup/difficulty.tsx');
    expect(paths).toContain('src/app/(app)/(tabs)/(train)/training-setup/[...segments].tsx');
    expect(paths).not.toContain('src/app/(app)/(tabs)/(train)/index.tsx');
  });

  test('generates Reader-free ZORA registry ownership for the running app runtime path', () => {
    const manifest = createManifest();
    const indexScreen = manifest.screens.index;
    if (!indexScreen) {
      throw new Error('Test manifest is missing the index screen.');
    }
    indexScreen.root = createScrollableScreenRoot();

    const files = new GeneratedAppFileGenerator().generateFiles('/tmp/demo', manifest, [], {
      includeStudio: true,
    });
    const rootLayout = files.find((file) => file.path === 'src/app/_layout.tsx')?.content ?? '';
    const studioShell =
      files.find((file) => file.path === 'src/generated/studioShell.tsx')?.content ?? '';
    const studioAppHeader =
      files.find((file) => file.path === 'src/generated/studioAppHeader.tsx')?.content ?? '';
    const runtimeShell =
      files.find((file) => file.path === 'src/generated/runtimeShell.tsx')?.content ?? '';
    const screen = files.find((file) => file.path === 'src/app/(app)/index.tsx')?.content ?? '';
    const generatedSource = files.map((file) => file.content).join('\n');

    expect(rootLayout).toContain("from '@ankhorage/zora/reader-free';");
    expect(runtimeShell).toContain("from '@ankhorage/zora/registry';");
    expect(rootLayout).not.toContain("from '@ankhorage/zora';");
    expect(generatedSource).not.toContain('@ankhorage/reader');
    expect(generatedSource).not.toContain('pdfjs-dist');
    expect(studioAppHeader).toContain('AppBar');
    expect(rootLayout).toContain('AppShell');
    expect(rootLayout).toContain('GeneratedThemeShell');
    expect(runtimeShell).toContain('createComponentRegistry');
    expect(rootLayout).not.toContain('STUDIO_ZORA_PLUGIN_CATALOG');
    expect(runtimeShell).toContain(
      'APP_EXTENSION_COMPONENT_REGISTRY as GENERATED_APP_EXTENSION_COMPONENT_REGISTRY',
    );
    expect(studioShell).toContain('APP_EXTENSION_INTERACTION_POLICY_SUPPORT');
    expect(runtimeShell).toContain(`const APP_COMPONENT_REGISTRY = createComponentRegistry(
  ZORA_BASE_COMPONENT_REGISTRY,
  GENERATED_APP_EXTENSION_COMPONENT_REGISTRY,
);`);
    expect(studioShell).toContain('builtInComponentRegistry: ZORA_BASE_COMPONENT_REGISTRY');
    expect(studioShell).toContain(
      "import { APP_EXTENSION_INTERACTION_POLICY_SUPPORT } from '@/generated/appExtensionRegistry';",
    );
    expect(runtimeShell).toContain(
      'export const runtimeComponentRegistry = APP_COMPONENT_REGISTRY;',
    );
    expect(rootLayout).toContain('componentMeta={ZORA_COMPONENT_META}');
    expect(rootLayout).toContain('bindableComponentMeta={ZORA_BINDABLE_COMPONENT_META}');
    expect(runtimeShell).toContain('registry: runtimeComponentRegistry');
    expect(rootLayout).toContain(
      '<GeneratedThemeShell theme={activeTheme} initialMode={activeThemeMode}>',
    );
    expect(runtimeShell).toContain(
      '<RuntimeRendererConfigProvider value={generatedRuntimeConfig}>',
    );
    expect(rootLayout).not.toContain('STUDIO_ZORA_COMPONENT_REGISTRY');
    expect(runtimeShell).toContain('ZORA_BASE_COMPONENT_REGISTRY');
    expect(rootLayout).not.toContain('ZORA_COMPONENT_REGISTRY as STUDIO_ZORA_COMPONENT_REGISTRY');
    expect(rootLayout).not.toContain('ZORA_COMPONENT_REGISTRY as BASE_ZORA_COMPONENT_REGISTRY');
    expect(rootLayout).not.toContain('SURFACE_COMPONENT_REGISTRY');
    expect(screen).toContain('<RuntimeScreen');
    expect(screen).toContain('screen={screenConfig}');
    expect(screen).toContain('<RuntimeRendererConfigProvider value={runtimeRendererConfig}>');
    expect(screen).toContain('useLocalSearchParams<SearchParams>()');
    expect(screen).toContain('useGlobalSearchParams<SearchParams>()');
    expect(screen).toContain("from '@ankhorage/zora/reader-free';");
  });

  test('keeps the complete ZORA registry for nested Reader screens', () => {
    const manifest = createManifest();
    const indexScreen = manifest.screens.index;
    if (!indexScreen) throw new Error('Test manifest is missing the index screen.');
    indexScreen.requires = { capabilities: { ebookReader: true } };
    indexScreen.root = {
      id: 'reader-screen',
      type: 'Screen',
      children: [
        {
          id: 'reader-content',
          type: 'Section',
          children: [{ id: 'reader', type: 'Reader', props: { format: 'epub' } }],
        },
      ],
    };

    const files = new GeneratedAppFileGenerator().generateFiles('/tmp/demo', manifest, [], {
      includeStudio: false,
    });
    const rootLayout = files.find((file) => file.path === 'src/app/_layout.tsx')?.content ?? '';
    const runtimeShell =
      files.find((file) => file.path === 'src/generated/runtimeShell.tsx')?.content ?? '';
    const screen = files.find((file) => file.path === 'src/app/(app)/index.tsx')?.content ?? '';

    expect(rootLayout).toContain("from '@ankhorage/zora';");
    expect(rootLayout).not.toContain("from '@ankhorage/zora/reader-free';");
    expect(runtimeShell).toContain('ZORA_COMPONENT_REGISTRY');
    expect(runtimeShell).not.toContain('ZORA_BASE_COMPONENT_REGISTRY');
    expect(screen).toContain("from '@ankhorage/zora';");
  });

  test('uses the complete Reader-enabled ZORA registry for Studio interaction-policy classification', () => {
    const manifest = createManifest();
    const indexScreen = manifest.screens.index;
    if (!indexScreen) throw new Error('Test manifest is missing the index screen.');
    indexScreen.requires = { capabilities: { ebookReader: true } };

    const files = new GeneratedAppFileGenerator().generateFiles('/tmp/demo', manifest, [], {
      includeStudio: true,
    });
    const studioShell =
      files.find((file) => file.path === 'src/generated/studioShell.tsx')?.content ?? '';
    const runtimeShell =
      files.find((file) => file.path === 'src/generated/runtimeShell.tsx')?.content ?? '';

    expect(studioShell).toContain('builtInComponentRegistry: ZORA_COMPONENT_REGISTRY');
    expect(runtimeShell).toContain(
      'export const runtimeComponentRegistry = APP_COMPONENT_REGISTRY;',
    );
  });

  test('binds standalone runtime capabilities through the released Expo Runtime owner', () => {
    const files = new GeneratedAppFileGenerator().generateFiles('/tmp/demo', createManifest(), [], {
      includeStudio: false,
    });
    const runtimeShell =
      files.find((file) => file.path === 'src/generated/runtimeShell.tsx')?.content ?? '';
    const executor = files.find(
      (file) => file.path === 'src/generated/runtimeCapabilityExecutor.ts',
    )?.content;

    expect(executor).toContain('executeExpoRuntimeCapabilityAsync');
    expect(executor).toContain('CAPABILITIES as NAVIGATOR_CAPABILITIES');
    expect(executor).toContain('CAPABILITIES as SURFACE_CAPABILITIES');
    expect(executor).toContain("capabilityId: 'navigator.navigate'");
    expect(executor).toContain("capabilityId: 'theme.setMode'");
    expect(executor).toContain('isGeneratedRuntimeHostInputValid');
    expect(executor).toContain('isNavigatorNavigateInput');
    expect(executor).toContain('isThemeSetModeInput');
    expect(executor).not.toContain("from '@ankhorage/studio");
    expect(runtimeShell).toContain('createGeneratedRuntimeCapabilityExecutor');
    expect(runtimeShell).toContain(
      "import { resolveExpoRuntimeRoutePath } from '@ankhorage/expo-runtime/capability-bridge';",
    );
    expect(runtimeShell).toContain('type Href');
    expect(runtimeShell).toContain(
      'const { resolvedPath, unusedParams } = resolveExpoRuntimeRoutePath(route, params);',
    );
    expect(runtimeShell).toContain(
      'router.navigate({ params: unusedParams, pathname: resolvedPath } as Href);',
    );
    expect(runtimeShell).toContain("setMode((input as { mode: 'dark' | 'light' }).mode)");
    expect(runtimeShell).not.toContain('eslint-disable');
    expect(runtimeShell).toContain('function useGeneratedRuntimeCapabilityExecutor()');
    expect(runtimeShell).toContain(
      'const runtimeCapabilityExecutor = useGeneratedRuntimeCapabilityExecutor();',
    );
    expect(runtimeShell).toContain(
      'const executeApplicationCapability = runtimeCapabilityExecutor.executeCapability;',
    );
    expect(runtimeShell).toContain('composeRuntimeCapabilityExecutor');
    expect(runtimeShell).toContain('createRuntimeApiCapabilityExecutor');
    expect(runtimeShell).toContain('operationTransport: runtimeApiOperationTransport');
    expect(runtimeShell).toContain('/api/runtime/external/');
    expect(runtimeShell).not.toContain('runtimeApiFetch');
    expect(runtimeShell).not.toContain('credentialResolver');
    expect(runtimeShell).not.toContain('composeZoraPlugins');
    expect(runtimeShell).not.toContain('ZORA_CORE_PLUGIN');
    expect(runtimeShell).not.toContain('GENERATED_APP_ZORA_PLUGINS');
    expect(runtimeShell).toContain('createComponentRegistry');
    expect(runtimeShell).not.toContain('APP_EXTENSION_INTERACTION_POLICY_SUPPORT');
    expect(runtimeShell).not.toContain("from '@ankhorage/studio/runtime'");
    expect(runtimeShell).not.toContain('STUDIO_ZORA_PLUGIN_CATALOG');
  });

  test('executes the generated standalone capability executor with owner-valid inputs only', async () => {
    const files = new GeneratedAppFileGenerator().generateFiles('/tmp/demo', createManifest(), [], {
      includeStudio: false,
    });
    const executor = files.find(
      (file) => file.path === 'src/generated/runtimeCapabilityExecutor.ts',
    );
    if (!executor) throw new Error('Expected the standalone executor to be generated.');

    const temporaryDirectory = await mkdtemp(join(process.cwd(), '.standalone-runtime-'));
    const executorPath = join(temporaryDirectory, 'runtimeCapabilityExecutor.ts');
    await writeFile(executorPath, executor.content, 'utf8');

    try {
      const module = (await import(executorPath)) as {
        createGeneratedRuntimeCapabilityExecutor: (host: {
          readonly navigate?: (input: unknown) => void;
          readonly setThemeMode?: (input: unknown) => void;
        }) => (request: {
          readonly capability: string;
          readonly input?: unknown;
        }) => Promise<unknown>;
      };
      const navigations: unknown[] = [];
      const modes: unknown[] = [];
      const executeCapability = module.createGeneratedRuntimeCapabilityExecutor({
        navigate: (input) => navigations.push(input),
        setThemeMode: (input) => modes.push(input),
      });

      expect(
        await executeCapability({ capability: 'navigator.navigate', input: {} }),
      ).toMatchObject({
        ok: false,
      });
      expect(
        await executeCapability({ capability: 'theme.setMode', input: { mode: 'system' } }),
      ).toMatchObject({ ok: false });
      expect(navigations).toEqual([]);
      expect(modes).toEqual([]);

      expect(
        await executeCapability({
          capability: 'navigator.navigate',
          input: { params: { tab: 'settings' }, route: '/settings' },
        }),
      ).toEqual({ data: null, ok: true });
      expect(
        await executeCapability({ capability: 'theme.setMode', input: { mode: 'dark' } }),
      ).toEqual({ data: null, ok: true });
      expect(navigations).toEqual([{ params: { tab: 'settings' }, route: '/settings' }]);
      expect(modes).toEqual([{ mode: 'dark' }]);

      const failingExecutor = module.createGeneratedRuntimeCapabilityExecutor({
        navigate: () => {
          throw new Error('router is unavailable');
        },
      });
      expect(
        await failingExecutor({ capability: 'navigator.navigate', input: { route: '/settings' } }),
      ).toMatchObject({
        diagnostics: [
          {
            code: 'capability-handler-failed',
            severity: 'error',
          },
        ],
        ok: false,
      });
    } finally {
      await rm(temporaryDirectory, { force: true, recursive: true });
    }
  });

  test('derives Studio admin route files from the canonical registry', () => {
    const source = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), 'layoutGenerator.ts'),
      { encoding: 'utf8' },
    );

    expect(source).toContain('STUDIO_ADMIN_ROUTE_REGISTRY.flatMap');
    expect(source).toContain('resolveStudioAdminRouteFilePath(route.id)');
    expect(source).not.toContain("path.join(appRootRel, 'ankh', 'auth', 'providers.tsx')");
    expect(source).not.toContain('type StudioAdminGeneratedRouteName =');
  });

  test('generates one canonical OAuth runtime without secret references', () => {
    const files = new GeneratedAppFileGenerator().generateFiles(
      '/tmp/demo',
      createOAuthManifest(),
      [],
      {
        includeStudio: false,
      },
    );
    const callbackFiles = files.filter((file) => file.path === 'src/app/auth/callback.tsx');
    const rootLayout = files.find((file) => file.path === 'src/app/_layout.tsx')?.content ?? '';
    const adapter = files.find((file) => file.path === 'src/auth/adapter.ts')?.content ?? '';
    const navigation = files.find((file) => file.path === 'src/auth/navigation.ts')?.content ?? '';
    const oauth = files.find((file) => file.path === 'src/auth/oauth.ts')?.content ?? '';
    const oauthCompletion =
      files.find((file) => file.path === 'src/auth/oauth-completion.ts')?.content ?? '';
    const oauthState = files.find((file) => file.path === 'src/auth/oauth-state.ts')?.content ?? '';
    const session = files.find((file) => file.path === 'src/auth/session.ts')?.content ?? '';
    const authScreen =
      files.find((file) => file.path === 'src/screens/auth-screen.tsx')?.content ?? '';
    const authScreenController =
      files.find((file) => file.path === 'src/auth/screen-controller.ts')?.content ?? '';
    const allGeneratedSource = files.map((file) => file.content).join('\n');

    expect(callbackFiles).toHaveLength(1);
    expect(rootLayout).toContain('<Stack.Screen key="oauth-callback" name="auth/callback" />');
    expect(navigation).toContain("AppState.addEventListener('change'");
    expect(navigation).toContain('await bootstrapAuthSession()');
    expect(adapter).toContain("import { getRandomBytes } from 'expo-crypto';");
    expect(adapter).toContain('oauthProviders: generatedOAuthProviders');
    expect(adapter).toContain('oauthRandomBytes: getRandomBytes');
    expect(adapter).toContain("['google']");
    expect(oauth).toContain('WebBrowser.openAuthSessionAsync');
    expect(oauthCompletion).toContain('Linking.createURL');
    expect(oauthCompletion).toContain('callback_already_completed');
    expect(oauth).toContain('cancelOAuthAttempt');
    expect(oauthState).toContain(
      "const OAUTH_TRANSPORT_ATTEMPT_KEY = 'ankh.auth.oauth.transport';",
    );
    expect(oauthState).toContain('interface StoredTransportAttempt {\n  attemptId: string;\n}');
    expect(oauth).toContain('GENERATED_OAUTH_PROVIDERS.find');
    expect(authScreen).toContain("import { AuthScreen } from '@ankhorage/zora/reader-free';");
    expect(authScreen).toContain('oauthProviders={generatedOAuthProviderItems.map');
    expect(authScreen).not.toContain('OAuthProviderList');
    expect(authScreen).not.toContain('KeyboardAvoidingView');
    expect(authScreen).not.toContain('StyleSheet');
    expect(authScreenController).toContain('startOAuthAuthorization');
    expect(session).toContain("import * as SecureStore from 'expo-secure-store'");
    expect(session).toContain("Platform.OS === 'ios' || Platform.OS === 'android'");
    expect(session).toContain("if (Platform.OS === 'web')");
    expect(allGeneratedSource).not.toContain('sentinel-phase3-secret-do-not-leak');
    expect(allGeneratedSource).not.toContain('credentialsRef');
    expect(allGeneratedSource).not.toContain('clientSecret');
    expect(allGeneratedSource).not.toContain('serviceRole');
  });

  test('injects canonical native target schemes into the generated OAuth runtime', () => {
    const manifest: AppManifest = {
      ...createOAuthManifest(),
      deploy: {
        targets: {
          web: { enabled: true },
          android: {
            enabled: true,
            package: 'com.example.android',
            scheme: 'ankh-android-auth',
          },
          ios: {
            enabled: true,
            bundleIdentifier: 'com.example.ios',
            scheme: 'ankh-ios-auth',
          },
        },
      },
    };
    const files = new GeneratedAppFileGenerator().generateFiles('/tmp/demo', manifest, [], {
      includeStudio: false,
    });
    const oauth = files.find((file) => file.path === 'src/auth/oauth-completion.ts')?.content ?? '';

    expect(oauth).toContain("android: 'ankh-android-auth'");
    expect(oauth).toContain("ios: 'ankh-ios-auth'");
    expect(oauth).not.toContain('com.example.android');
    expect(oauth).not.toContain('com.example.ios');
  });

  test('generates a Supabase Auth adapter that only reads Expo public env statically', () => {
    const adapter = getGeneratedAuthAdapter(createOAuthManifest());

    expect(adapter).toContain('process.env.EXPO_PUBLIC_SUPABASE_URL');
    expect(adapter).toContain('process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY');
    expect(adapter).toContain(
      "const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';",
    );
    expect(adapter).toContain(
      "const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';",
    );
    expect(adapter).toContain('supabaseUrl.length > 0 && supabaseAnonKey.length > 0');
    expect(adapter).toContain('url: supabaseUrl');
    expect(adapter).toContain('anonKey: supabaseAnonKey');
    expect(adapter).toContain('createMissingSupabaseAuthAdapter()');
    expect(adapter).toContain('missing-supabase-auth-env');
    expect(adapter).toContain(
      'Run generated Infra Up successfully, verify EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in the app .env.local, then restart Expo.',
    );

    expect(adapter).not.toContain('readEnv(');
    expect(adapter).not.toContain('env[name]');
    expect(adapter).not.toContain('globalThis.process');
    expect(adapter).not.toContain('generatedLocalSupabaseUrl');
    expect(adapter).not.toContain('generatedLocalSupabaseAnonKey');
    expect(adapter).not.toContain('shouldUseGeneratedLocalSupabaseFallback');
    expect(adapter).not.toContain("readEnv('SUPABASE_URL')");
    expect(adapter).not.toContain("readEnv('SUPABASE_ANON_KEY')");
    expect(adapter).not.toContain('process.env.SUPABASE_URL');
    expect(adapter).not.toContain('process.env.SUPABASE_ANON_KEY');
    expect(adapter).not.toContain(
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IjEyMzQ1Njc4OTAiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTUxNjIzOTAyMn0.UYDs1JMK4NH23zXO1aEDLOO_iUYIrOHwzqDqaea-6FY',
    );
  });

  test('does not let namespace or networking domain affect generated Auth endpoint source', () => {
    const firstManifest = createOAuthManifest();
    const secondBase = createOAuthManifest();
    const secondManifest: AppManifest = {
      ...secondBase,
      infra: {
        ...secondBase.infra,
        environments: {
          ...secondBase.infra.environments,
          local: {
            ...secondBase.infra.environments.local,
            networking: { domain: 'local.example.test' },
          },
        },
      },
    };

    expect(getGeneratedAuthAdapter(firstManifest)).toBe(getGeneratedAuthAdapter(secondManifest));
  });

  test('keeps generated Auth endpoint source independent of project display identity', () => {
    const base = createOAuthManifest();
    const manifest: AppManifest = {
      ...base,
      metadata: { ...base.metadata, slug: 'scanner' },
      infra: {
        ...base.infra,
        environments: {
          ...base.infra.environments,
          local: {
            ...base.infra.environments.local,
            networking: { domain: 'local.example.test' },
          },
        },
      },
    };

    const adapter = getGeneratedAuthAdapter(manifest);

    expect(adapter).not.toContain('scanner');
    expect(adapter).not.toContain('local.example.test');
    expect(adapter).not.toContain('local-example-test');
    expect(adapter).not.toContain('127.0.0.1');
    expect(adapter).not.toMatch(/http:\/\/localhost:\d+/);
    expect(adapter).not.toMatch(/http:\/\/127\.0\.0\.1:\d+/);
  });

  test('does not retain Studio-owned local Supabase endpoint calculation', () => {
    const source = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), 'layoutGenerator.ts'),
      { encoding: 'utf8' },
    );

    expect(source).not.toContain('SUPABASE_LOCAL_PORT_BASE');
    expect(source).not.toContain('SUPABASE_LOCAL_PORT_BUCKET_SIZE');
    expect(source).not.toContain('SUPABASE_LOCAL_PORT_BUCKET_COUNT');
    expect(source).not.toContain('SUPABASE_LOCAL_PORT_REFERENCE_PROJECT');
    expect(source).not.toContain('resolveGeneratedLocalSupabaseUrl');
    expect(source).not.toContain('resolveMinikubeNamespace');
    expect(source).not.toContain('resolveSupabaseLocalApiPort');
    expect(source).not.toContain('resolveSupabaseLocalPortBucket');
    expect(source).not.toContain('hashProjectId');
    expect(source).not.toContain('localSupabaseUrl');
  });

  test('does not generate OAuth artifacts when OAuth is disabled', () => {
    const manifest = createOAuthManifest();
    if (manifest.infra.environments.local.auth?.oauth)
      manifest.infra.environments.local.auth.oauth.enabled = false;
    const files = new GeneratedAppFileGenerator().generateFiles('/tmp/demo', manifest, [], {
      includeStudio: false,
    });
    const paths = files.map((file) => file.path);

    expect(paths).not.toContain('src/auth/oauth.ts');
    expect(paths).not.toContain('src/app/(auth)/auth/callback.tsx');
    expect(paths).not.toContain('src/app/auth/callback.tsx');
    expect(files.map((file) => file.content).join('\n')).not.toContain('OAuthProviderList');
  });
});
