import { useEffect, useMemo, useSyncExternalStore } from 'react';

import type { AppManifest, StateAdapter } from '@ankhorage/contracts';
import {
  ExpoAuthoringRouteScreen,
  resolveExpoAuthoringRouteDelivery,
} from '@ankhorage/expo-runtime/route-delivery';
import { resolveExpoRouterRoute } from '@ankhorage/navigator';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';
import { Text } from '@ankhorage/zora';

import { createScreenSelectionExecutor } from '@/features/screen-management/application/createScreenSelectionExecutor';
import type {
  EmbeddedTargetAuthoringRouteParameters,
  EmbeddedTargetScope,
  EmbeddedTargetScreenBrowserPresentation,
} from '@/types/embeddedTargetApplication';

import { createAuthoringDraftExecutor } from '../../application/createAuthoringDraftExecutor';
import { DRAFT_MUTATION_CAPABILITY } from '../../constants/authoringMutation';
import { composeAuthoringFeedback } from '../../domain/composeAuthoringFeedback';
import { composeLayerTree } from '../../domain/composeLayerTree';
import { createAuthoringDraftContext } from '../../domain/createAuthoringDraftContext';
import { createAuthoringDraftPath } from '../../domain/createAuthoringDraftPath';
import { createAuthoringDraftSeeds } from '../../domain/createAuthoringDraftSeeds';
import { createAuthoringDraftStore } from '../../domain/createAuthoringDraftStore';
import { createAuthoringRouteParameters } from '../../domain/createAuthoringRouteParameters';
import { createLiveAuthoringConfiguration } from '../../domain/createLiveAuthoringConfiguration';
import { reconcileAuthoringDraft } from '../../domain/reconcileAuthoringDraft';

import { EmbeddedTargetComponentPicker } from './EmbeddedTargetComponentPicker';
import { useAuthoringMediaDraft } from './useAuthoringMediaDraft';
import { useAuthoringScreenDraft } from './useAuthoringScreenDraft';
import { useLayerTree } from './useLayerTree';

/***
 * Deliver one Templates authoring route with the active Studio draft and scoped edit authority.
 *
 * The route values come from Studio's tool state and canvas selection, not from a navigator.
 */
export function EmbeddedTargetAuthoringRoute({
  authoringStateAdapter,
  navigatorPath,
  onSelectScreen,
  routeId,
  routeParameters,
  screenBrowserPresentation,
  scope,
}: {
  readonly authoringStateAdapter: StateAdapter | undefined;
  readonly routeId: string;
  readonly routeParameters: EmbeddedTargetAuthoringRouteParameters;
  readonly scope: EmbeddedTargetScope;
  readonly screenBrowserPresentation: EmbeddedTargetScreenBrowserPresentation;
  readonly navigatorPath?: readonly string[];
  readonly onSelectScreen: (screenId: string) => void;
}) {
  const { manifest, projectId, revisionId } = scope;
  const authoring = useAuthoringDraft(scope, authoringStateAdapter, routeParameters);
  const media = useAuthoringMediaDraft(scope, authoringStateAdapter, authoring.capabilityExecutor);
  const creation = useAuthoringScreenDraft(scope, authoringStateAdapter, media.capabilityExecutor);
  const layers = useLayerTree(
    scope,
    authoringStateAdapter,
    creation.capabilityExecutor,
    routeParameters.screenId,
  );
  if (projectId === undefined || revisionId === undefined) {
    return <Text>Live authoring is unavailable outside an active project revision.</Text>;
  }
  const configuration = createLiveAuthoringConfiguration(
    manifest,
    projectId,
    revisionId,
    navigatorPath === undefined ? routeParameters : { ...routeParameters, navigatorPath },
    scope.authoringExecutor !== undefined,
    authoring.draft,
    media.mediaDraft,
    creation.screenDraft,
    { canStoreMedia: scope.canStoreMedia, mediaUris: scope.mediaUris },
    screenBrowserPresentation,
  );
  const route = configuration.routes.find(({ id }) => id === routeId);
  if (route === undefined) return <Text>{`Authoring route '${routeId}' is unavailable.`}</Text>;
  const resolvedRoute = resolveExpoRouterRoute({
    id: route.id,
    parameters: createAuthoringRouteParameters(route.id),
    pathname: route.pathname,
  });
  const presented =
    routeId === 'properties' || routeId === 'master-detail'
      ? composeAuthoringFeedback(configuration, routeId)
      : routeId === 'screen-detail' && layers.layerTree !== undefined
        ? composeLayerTree(configuration, layers.layerTree())
        : configuration;
  const delivery = resolveExpoAuthoringRouteDelivery(presented, {
    capabilityExecutor:
      routeId === 'screens'
        ? createScreenSelectionExecutor({
            baseExecutor: layers.capabilityExecutor,
            onSelectScreen,
            screenRegistry: manifest.screens,
          })
        : layers.capabilityExecutor,
    componentRegistry: scope.registry,
    manifest,
    projectRevision: { projectId, revisionId },
    route: resolvedRoute,
    routeParameters,
    selectedNodes: resolveSelectedNodes(manifest, routeParameters.nodeId, routeParameters.screenId),
    stateAdapter: authoringStateAdapter,
  });

  if (delivery.status !== 'available') return <Text>{delivery.reason}</Text>;
  if (routeId !== 'properties') return <ExpoAuthoringRouteScreen delivery={delivery} />;
  return (
    <>
      <ExpoAuthoringRouteScreen delivery={delivery} />
      <EmbeddedTargetComponentPicker
        authoringStateAdapter={authoringStateAdapter}
        routeParameters={routeParameters}
        scope={scope}
      />
    </>
  );
}

/***
 * Keep the selected node's input drafts in the Runtime state adapter and, under Edit authority only,
 * add the draft capability beside the scoped manifest mutations.
 */
function useAuthoringDraft(
  scope: EmbeddedTargetScope,
  stateAdapter: StateAdapter | undefined,
  { nodeId, screenId }: EmbeddedTargetAuthoringRouteParameters,
) {
  const { authoringExecutor, manifest, projectId, revisionId } = scope;
  const selection = useMemo(
    () => resolveSelection(manifest, nodeId, screenId),
    [manifest, nodeId, screenId],
  );
  const path = useMemo(
    () =>
      authoringExecutor === undefined ||
      selection === undefined ||
      projectId === undefined ||
      revisionId === undefined
        ? undefined
        : createAuthoringDraftPath(projectId, revisionId, selection.screenId, selection.node.id),
    [authoringExecutor, projectId, revisionId, selection],
  );
  const store = useMemo(() => createAuthoringDraftStore(stateAdapter, path), [path, stateAdapter]);
  const stored = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const draft = useMemo(
    () =>
      path === undefined || selection === undefined
        ? undefined
        : reconcileAuthoringDraft(stored, createAuthoringDraftSeeds(manifest, selection.node)),
    [manifest, path, selection, stored],
  );
  useEffect(() => {
    if (draft !== undefined && draft !== stored) store.set(draft);
  }, [draft, store, stored]);
  const capabilityExecutor = useMemo<RuntimeCapabilityExecutor | undefined>(() => {
    if (
      authoringExecutor === undefined ||
      stateAdapter === undefined ||
      selection === undefined ||
      projectId === undefined ||
      revisionId === undefined
    )
      return authoringExecutor;
    const draftExecutor = createAuthoringDraftExecutor({
      manifest,
      node: selection.node,
      projectId,
      revisionId,
      screenId: selection.screenId,
      stateAdapter,
    });
    return (args) =>
      args.capability === DRAFT_MUTATION_CAPABILITY ? draftExecutor(args) : authoringExecutor(args);
  }, [authoringExecutor, manifest, projectId, revisionId, selection, stateAdapter]);

  return {
    capabilityExecutor,
    draft: path === undefined ? undefined : createAuthoringDraftContext(stored, path, draft),
  };
}

/*** Resolve the canonical screen and node selected by the route parameters. */
function resolveSelection(
  manifest: AppManifest,
  nodeId: string | undefined,
  screenId: string | undefined,
) {
  if (nodeId === undefined) return undefined;
  const result = resolveManifestUiNode(manifest, nodeId, screenId);
  return result.status === 'resolved' ? result.resolved : undefined;
}

/*** Project the existing Runtime selection into the owner-published live authoring context. */
function resolveSelectedNodes(
  manifest: EmbeddedTargetScope['manifest'],
  nodeId: string | undefined,
  screenId: string | undefined,
) {
  if (nodeId === undefined) return {};
  const result = resolveManifestUiNode(manifest, nodeId, screenId);
  return result.status === 'resolved' ? { [nodeId]: result.resolved.node } : {};
}
