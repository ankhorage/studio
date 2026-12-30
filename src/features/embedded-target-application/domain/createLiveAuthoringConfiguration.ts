import type { AppManifest } from '@ankhorage/contracts';
import {
  type AnkhAuthoringDraftContext,
  type AnkhAuthoringMediaDraftContext,
  type AnkhAuthoringScreenBrowserPresentation,
  type AnkhAuthoringScreenDraftContext,
  type AnkhAuthoringStructurePresentationVariants,
  createAnkhAuthoringConfiguration,
  resolveManifestUiNode,
} from '@ankhorage/templates/authoring';

import { SCREEN_SELECTION_CAPABILITY } from '@/features/screen-management/constants/screenSelection';

import {
  MEDIA_MUTATION_CAPABILITIES,
  MEDIA_STORAGE_CAPABILITIES,
  NODE_MUTATION_CAPABILITIES,
} from '../constants/authoringMutation';
import {
  SCREEN_CREATION_CAPABILITY,
  SCREEN_MUTATION_CAPABILITIES,
  SCREEN_REMOVAL_CAPABILITY,
} from '../constants/screenMutation';
import { THEME_MUTATION_CAPABILITY } from '../constants/themeMutation';

import { createAuthoringBindingCapabilities } from './createAuthoringBindingCapabilities';
import { createAuthoringStateSources } from './createAuthoringStateSources';

const AUTHORING_STATE_PREFIX = ['workspace', 'authoring'] as const;

// These are value paths within each published Contracts descriptor, not manifest paths. Templates
// retains its descriptor hints, mutation capabilities and read-only restrictions for every variant.
const STUDIO_STRUCTURE_PRESENTATION_VARIANTS: AnkhAuthoringStructurePresentationVariants = {
  componentDataBindingRegistry: { '': 'collection', '*': 'section' },
  metadata: { '': 'compact', description: 'property-value', name: 'property-value' },
  requirements: { '': 'section', capabilities: 'collection', permissions: 'collection' },
  theme: { '': 'section', colors: 'property-source', dark: 'compact', light: 'compact' },
  themeColorConfig: { '': 'section', definitions: 'collection', mapping: 'property-source' },
  themeColors: { '': 'compact', primaryColor: 'property-value' },
  themeRadii: { '': 'collection', '*': 'property-value' },
  themeShadows: { '': 'collection', '*': 'property-value' },
  themeSpacing: { '': 'collection', '*': 'property-value' },
  themeTypography: { '': 'section', sizes: 'collection', 'sizes/*': 'property-value' },
  uiNode: { '': 'property-source', children: 'collection', slots: 'collection' },
};

/*** Project the active draft through Templates, with independent owner contexts available on their own routes. */
export function createLiveAuthoringConfiguration(
  manifest: AppManifest,
  projectId: string,
  revisionId: string,
  target: {
    readonly nodeId?: string;
    readonly recipeName?: string;
    readonly screenId?: string;
  } = {},
  hasEditAuthority = false,
  draft?: AnkhAuthoringDraftContext,
  mediaDraft?: AnkhAuthoringMediaDraftContext,
  screenDraft?: AnkhAuthoringScreenDraftContext,
  media: {
    readonly canStoreMedia?: boolean;
    readonly mediaUris?: Readonly<Record<string, string>>;
  } = {},
  screenBrowserPresentation: AnkhAuthoringScreenBrowserPresentation = 'vertical-list',
) {
  const screen = resolveAuthoringScreen(manifest, target);
  const node = resolveAuthoringNode(manifest, target);
  const theme = manifest.themes[manifest.activeThemeId];
  const manifestPath = [...AUTHORING_STATE_PREFIX, projectId, revisionId, 'manifest'];
  const configuration = createAnkhAuthoringConfiguration({
    ...(target.recipeName === undefined ? {} : { componentRecipeName: target.recipeName }),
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
    ...(media.mediaUris === undefined ? {} : { mediaUris: media.mediaUris }),
    ...(hasEditAuthority
      ? {
          mutationCapabilities: {
            ...NODE_MUTATION_CAPABILITIES,
            ...MEDIA_MUTATION_CAPABILITIES,
            ...(media.canStoreMedia === true ? MEDIA_STORAGE_CAPABILITIES : {}),
            ...SCREEN_MUTATION_CAPABILITIES,
            screenCreate: SCREEN_CREATION_CAPABILITY,
            screenRemove: SCREEN_REMOVAL_CAPABILITY,
            theme: THEME_MUTATION_CAPABILITY,
          },
          mutationContext: {
            input: {
              projectId: { kind: 'literal' as const, value: projectId },
              revisionId: { kind: 'literal' as const, value: revisionId },
            },
          },
          ...(mediaDraft === undefined ? {} : { mediaDraft }),
          ...(screenDraft === undefined ? {} : { screenDraft }),
        }
      : {}),
    screenBrowserPresentation,
    structurePresentationVariants: STUDIO_STRUCTURE_PRESENTATION_VARIANTS,
    screenRegistry: manifest.screens,
    screenSelection: { capability: SCREEN_SELECTION_CAPABILITY },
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
            stateSources: createAuthoringStateSources(manifest),
            ...(draft === undefined ? {} : { draft }),
          },
        }),
  });
  return configuration;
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
