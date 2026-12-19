import type { AppManifest, ScreenSpec } from '@ankhorage/contracts';
import type { ComponentRegistry } from '@ankhorage/runtime';
import { RuntimeRenderer, useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Text } from '@ankhorage/zora/text';

/*** Render the canonical screen result, withholding project chapter content after a failed project load. */
export function StudioRuntimeScreen({
  manifest,
  registry,
  screen,
}: {
  readonly manifest: AppManifest;
  readonly registry: ComponentRegistry;
  readonly screen: ScreenSpec;
}) {
  const { resultLifecycle } = useRuntimeRendererConfig();
  if (screen.id !== 'studio-workspace' && resultLifecycle?.openProject === 'error') {
    return <Text>The requested project could not be found.</Text>;
  }
  if (screen.id !== 'studio-workspace' && resultLifecycle?.openProject === 'loading') return null;
  return (
    <RuntimeRenderer
      dataBindings={manifest.dataBindings}
      isRoot
      node={screen.root}
      registry={registry}
    />
  );
}
