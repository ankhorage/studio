import type { AppManifest } from '@ankhorage/contracts';
import { createAnkhAuthoringConfiguration } from '@ankhorage/templates/authoring';

const AUTHORING_STATE_PREFIX = ['workspace', 'authoring'] as const;

/*** Project the active draft through Templates while retaining only the authoring routes Studio can deliver live. */
export function createLiveAuthoringConfiguration(
  manifest: AppManifest,
  projectId: string,
  revisionId: string,
) {
  const [screen] = Object.values(manifest.screens);
  const theme = manifest.themes[manifest.activeThemeId];
  const manifestPath = [...AUTHORING_STATE_PREFIX, projectId, revisionId, 'manifest'];
  const configuration = createAnkhAuthoringConfiguration({
    screenMetadata: {
      ...(screen.description === undefined ? {} : { description: screen.description }),
      id: screen.id,
      name: screen.name,
      ...(screen.title === undefined ? {} : { title: screen.title }),
    },
    screenRegistry: manifest.screens,
    screenRequirements: screen.requires ?? {},
    statePaths: {
      screenMetadata: [...manifestPath, 'screens', screen.id],
      screenRegistry: [...manifestPath, 'screens'],
      screenRequirements: [...manifestPath, 'screens', screen.id, 'requires'],
      theme: [...manifestPath, 'themes', manifest.activeThemeId],
    },
    theme,
  });
  return {
    ...configuration,
    routes: configuration.routes.map((route) =>
      route.availability === 'manifest-ready' && route.id !== 'screens' && route.id !== 'theme'
        ? {
            ...route,
            availability: 'unavailable' as const,
            reason:
              'Parameterized authoring route delivery is unavailable until Expo Runtime aligns Templates and Navigator pathnames.',
          }
        : route,
    ),
  };
}
