import type {
  AppManifest,
  AppNavigatorManifest,
  ScreenSpec,
  ThemeConfig,
} from '@ankhorage/contracts';
import { ExpoRuntimeProviders, resolveExpoRuntimePlan } from '@ankhorage/expo-runtime';
import { ManifestProvider, RuntimeRendererConfigProvider, RuntimeScreen } from '@ankhorage/runtime';
import { createZoraComponentRegistry } from '@ankhorage/zora/registry';
import { ZoraProvider } from '@ankhorage/zora/web/runtime';
import { useMemo } from 'react';

/*** Render one persisted target application inside Studio with an isolated Runtime and ZORA scope. */
export function EmbeddedTargetApplication({
  manifest,
  screenId,
}: {
  readonly manifest: AppManifest;
  /** Select a target screen while a future Navigator-owned embedded host is unavailable. */
  readonly screenId?: string;
}) {
  const registry = useMemo(createZoraComponentRegistry, []);
  const runtimePlan = useMemo(() => resolveExpoRuntimePlan(manifest), [manifest]);
  const targetScreenId = screenId ?? resolveInitialScreenId(manifest.navigator);
  const screen = resolveTargetScreen(manifest, targetScreenId);
  const themeConfig = createTargetThemeConfig(manifest.themes[manifest.activeThemeId]);

  return (
    <ZoraProvider mode={manifest.activeThemeMode} themeConfig={themeConfig}>
      <ExpoRuntimeProviders providers={runtimePlan.providers}>
        <ManifestProvider activeScreenId={screen.id} manifest={manifest}>
          <RuntimeRendererConfigProvider value={{ registry }}>
            <RuntimeScreen manifest={manifest} registry={registry} screen={screen} />
          </RuntimeRendererConfigProvider>
        </ManifestProvider>
      </ExpoRuntimeProviders>
    </ZoraProvider>
  );
}

/*** Preserve the target manifest theme across ZORA's record-shaped web runtime boundary. */
function createTargetThemeConfig(theme: ThemeConfig): Record<string, unknown> {
  return {
    dark: theme.dark,
    id: theme.id,
    light: theme.light,
    name: theme.name,
    ...(theme.recipes === undefined ? {} : { recipes: theme.recipes }),
    ...(theme.tokens === undefined ? {} : { tokens: theme.tokens }),
  };
}

/*** Resolve the initial leaf screen without creating a Studio-owned navigator. */
function resolveInitialScreenId(navigator: AppNavigatorManifest): string {
  const route =
    navigator.routes.find(({ name }) => name === navigator.initialRouteName) ?? navigator.routes[0];

  if (route.screenId !== undefined) return route.screenId;
  if (route.navigator !== undefined) return resolveInitialScreenId(route.navigator);

  throw new Error(`Embedded target application route '${route.name}' has no screen.`);
}

/*** Resolve the persisted target screen before passing it to the canonical Runtime renderer. */
function resolveTargetScreen(manifest: AppManifest, screenId: string): ScreenSpec {
  const screen = Object.values(manifest.screens).find(({ id }) => id === screenId);
  if (screen === undefined) {
    throw new Error(`Embedded target application is missing screen '${screenId}'.`);
  }
  return screen;
}
