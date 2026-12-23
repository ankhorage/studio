import type { AppManifest } from '@ankhorage/contracts';
import {
  type AnkhAuthoringDraftContext,
  type AnkhAuthoringMediaDraftContext,
  createAnkhAuthoringConfiguration,
  resolveManifestUiNode,
} from '@ankhorage/templates/authoring';

import {
  MEDIA_MUTATION_CAPABILITIES,
  NODE_MUTATION_CAPABILITIES,
} from '../constants/authoringMutation';
import { SCREEN_MUTATION_CAPABILITIES } from '../constants/screenMutation';
import { THEME_MUTATION_CAPABILITY } from '../constants/themeMutation';
import { createAuthoringBindingCapabilities } from './createAuthoringBindingCapabilities';
import { createAuthoringEventInputControls } from './createAuthoringEventInputControls';

const AUTHORING_STATE_PREFIX = ['workspace', 'authoring'] as const;

/*** Project the active draft through Templates, with independent owner contexts available on their own routes. */
export function createLiveAuthoringConfiguration(
  manifest: AppManifest,
  projectId: string,
  revisionId: string,
  target: { readonly nodeId?: string; readonly screenId?: string } = {},
  hasEditAuthority = false,
  draft?: AnkhAuthoringDraftContext,
  mediaDraft?: AnkhAuthoringMediaDraftContext,
) {
  const screen = resolveAuthoringScreen(manifest, target);
  const node = resolveAuthoringNode(manifest, target);
  const theme = manifest.themes[manifest.activeThemeId];
  const manifestPath = [...AUTHORING_STATE_PREFIX, projectId, revisionId, 'manifest'];
  const configuration = createAnkhAuthoringConfiguration({
    ...(node === undefined ? {} : { componentDataBindingRegistry: manifest.dataBindings ?? {} }),
    ...(screen === undefined
      ? {}
      : {
          screenMetadata: {
            ...(screen.description === undefined ? {} : { description: screen.description }),
            id: screen.id,
            name: screen.name,
            ...(screen.title === undefined ? {} : { title: screen.title }),
          },
          screenRequirements: screen.requires ?? {},
        }),
    mediaManifest: manifest,
    ...(hasEditAuthority
      ? {
          mutationCapabilities: {
            ...NODE_MUTATION_CAPABILITIES,
            ...MEDIA_MUTATION_CAPABILITIES,
            ...SCREEN_MUTATION_CAPABILITIES,
            theme: THEME_MUTATION_CAPABILITY,
          },
          mutationContext: {
            input: {
              projectId: { kind: 'literal' as const, value: projectId },
              revisionId: { kind: 'literal' as const, value: revisionId },
            },
          },
          ...(mediaDraft === undefined ? {} : { mediaDraft }),
        }
      : {}),
    screenRegistry: manifest.screens,
    statePaths: {
      screenRegistry: [...manifestPath, 'screens'],
      theme: [...manifestPath, 'themes', manifest.activeThemeId],
      ...(screen === undefined
        ? {}
        : {
            screenMetadata: [...manifestPath, 'screens', screen.id],
            screenRequirements: [...manifestPath, 'screens', screen.id, 'requires'],
          }),
      ...(node === undefined
        ? {}
        : {
            componentDataBindingRegistry: [...manifestPath, 'dataBindings'],
            uiNode: [...manifestPath, ...node.path.split('.')],
          }),
    },
    theme,
    ...(node === undefined ? {} : { uiNode: node.node }),
    ...(!hasEditAuthority || node === undefined
      ? {}
      : {
          authoringInputs: {
            bindingCapabilities: createAuthoringBindingCapabilities(manifest),
            screenId: node.screenId,
            ...(draft === undefined ? {} : { draft }),
          },
        }),
  });
  const { bindings: bindingsScreen } = configuration.screens;
  if (!hasEditAuthority || node === undefined || draft === undefined || !bindingsScreen) {
    return configuration;
  }
  const eventInputs = createAuthoringEventInputControls({
    draft,
    manifest,
    node: node.node,
    projectId,
    revisionId,
    screenId: node.screenId,
  });
  return {
    ...configuration,
    dataBindings: { ...configuration.dataBindings, ...eventInputs.bindings },
    screens: {
      ...configuration.screens,
      bindings: {
        ...bindingsScreen,
        children: [...(bindingsScreen.children ?? []), ...eventInputs.nodes],
      },
    },
  };
}

/*** Resolve the exact route-selected screen or the unambiguous selected node owner; never choose an arbitrary screen. */
function resolveAuthoringScreen(
  manifest: AppManifest,
  target: { readonly nodeId?: string; readonly screenId?: string },
) {
  if (target.screenId !== undefined) return manifest.screens[target.screenId];
  if (target.nodeId === undefined) return undefined;
  const resolution = resolveManifestUiNode(manifest, target.nodeId);
  return resolution.status === 'resolved'
    ? manifest.screens[resolution.resolved.screenId]
    : undefined;
}

/*** Resolve one route-selected node through Templates before exposing its value or state path. */
function resolveAuthoringNode(
  manifest: AppManifest,
  target: { readonly nodeId?: string; readonly screenId?: string },
) {
  if (target.nodeId === undefined) return undefined;
  const resolution = resolveManifestUiNode(manifest, target.nodeId, target.screenId);
  return resolution.status === 'resolved' ? resolution.resolved : undefined;
}
