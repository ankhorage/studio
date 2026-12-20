import { createExpoProjectMaterializer } from '@ankhorage/projects';

/*** Compose the canonical Projects materializer for one isolated Studio workspace. */
export function createStudioProjectMaterializer(targetDirectory: string) {
  return createExpoProjectMaterializer({
    navigator: {
      bindings: { guards: {}, screens: {} },
      expoRouterVersion: '58.1.0',
      platform: 'web',
    },
    targetDirectory,
  });
}
