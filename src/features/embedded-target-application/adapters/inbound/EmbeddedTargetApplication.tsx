import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  type AppManifest,
  isSerializableValue,
  parseAppManifest,
  type StateAdapter,
} from '@ankhorage/contracts';
import { createExpoMediaPickerAdapter } from '@ankhorage/expo-runtime/media-picker';
import {
  type RuntimeCapabilityExecutor,
  type RuntimeMediaAssetResolver,
  useManifestContext,
  useRuntimeRendererConfig,
} from '@ankhorage/runtime';
import { Text } from '@ankhorage/zora';

import type {
  AuthoringMediaStorageHost,
  EmbeddedTargetAuthoringState,
} from '@/types/embeddedTargetApplication';

import { createAuthoringMediaAssetResolver } from '../../domain/createAuthoringMediaAssetResolver';
import { createAuthoringMediaUris } from '../../domain/createAuthoringMediaUris';
import { createProjectAuthoringStateStore } from '../../domain/createProjectAuthoringStateStore';
import { readOpenProject } from '../../domain/readOpenProject';

import { EmbeddedTargetRuntime } from './EmbeddedTargetRuntime';
import { resolveEmbeddedTarget } from './resolveEmbeddedTarget';

const styles = StyleSheet.create({ frame: { flex: 1, minHeight: 0, overflow: 'hidden' } });

/***
 * Render the persisted application of the open project inside Studio's manifest-driven workspace.
 *
 * The project is read from the destination screen's `openProject` loader result instead of a bound
 * prop, because Runtime resolves media references in props and would rewrite the target's own manifest.
 */
export function EmbeddedTargetApplication({
  preview = false,
  resultSlot,
}: {
  readonly preview?: boolean;
  readonly resultSlot?: string;
}) {
  const { executeCapability, resultSlots, writeResultSlot } = useRuntimeRendererConfig();
  const { stateAdapter } = useManifestContext();
  const openProject = readOpenProject(resultSlots?.openProject);
  const project = resolveEmbeddedTarget({
    openProject,
    preview,
    resultSlot,
    value: resultSlots?.[resultSlot ?? 'openProject'],
  });
  const projectManifest = project?.manifest;
  const parsed = useMemo(
    () => (projectManifest === undefined ? undefined : parseAppManifest(projectManifest)),
    [projectManifest],
  );
  const authoringStateStore = useMemo(
    () => createProjectAuthoringStateStore(stateAdapter, project?.id),
    [project?.id, stateAdapter],
  );
  const authoringState = useSyncExternalStore(
    authoringStateStore.subscribe,
    authoringStateStore.getSnapshot,
    authoringStateStore.getSnapshot,
  );
  const resolveMediaAsset = useMemo(
    () =>
      createAuthoringMediaAssetResolver({
        hostUrl: process.env.EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL,
        projectId: project?.id,
        revisionId: project?.revisionId,
      }),
    [project?.id, project?.revisionId],
  );
  // Writes the same loader slot as Save, so the saved media revision remounts the target.
  const openStoredProject = useCallback(
    (storedProject: unknown) => {
      if (isSerializableValue(storedProject)) writeResultSlot?.('openProject', storedProject);
    },
    [writeResultSlot],
  );
  const saveDraft = useCallback(
    (manifest: AppManifest) => {
      if (project?.revisionId === undefined || !isSerializableValue(manifest)) return;
      stateAdapter?.set(
        ['workspace', 'authoring', project.id, project.revisionId, 'manifest'],
        manifest,
      );
    },
    [project, stateAdapter],
  );

  if (project === undefined || parsed === undefined) return null;
  if (!parsed.ok) return <Text>{`The project manifest is invalid: ${parsed.message}`}</Text>;

  return (
    <LiveEmbeddedTargetApplication
      authoringState={resultSlot === undefined ? authoringState : { mode: 'preview' }}
      executeCapability={
        resultSlot === undefined && writeResultSlot !== undefined ? executeCapability : undefined
      }
      initialManifest={parsed.manifest}
      key={`${project.id}:${project.revisionId ?? ''}`}
      projectId={resultSlot === undefined ? project.id : undefined}
      resolveMediaAsset={resolveMediaAsset}
      revisionId={resultSlot === undefined ? project.revisionId : undefined}
      stateAdapter={stateAdapter}
      onManifestChange={resultSlot === undefined ? saveDraft : () => undefined}
      onProjectStored={openStoredProject}
      onSelectionChange={
        resultSlot === undefined ? authoringStateStore.setSelectedComponentId : () => undefined
      }
    />
  );
}

/*** Keep inline edits in one live manifest until the existing save and reload flow replaces its source. */
function LiveEmbeddedTargetApplication({
  authoringState,
  executeCapability,
  initialManifest,
  onManifestChange,
  onProjectStored,
  onSelectionChange,
  projectId,
  resolveMediaAsset,
  revisionId,
  stateAdapter,
}: {
  readonly authoringState: EmbeddedTargetAuthoringState;
  readonly executeCapability: RuntimeCapabilityExecutor | undefined;
  readonly initialManifest: AppManifest;
  readonly projectId: string | undefined;
  readonly resolveMediaAsset: RuntimeMediaAssetResolver | undefined;
  readonly revisionId: string | undefined;
  readonly stateAdapter: StateAdapter | undefined;
  readonly onManifestChange: (manifest: AppManifest) => void;
  readonly onProjectStored: (project: unknown) => void;
  readonly onSelectionChange: (componentId: string | undefined) => void;
}) {
  const [manifest, setManifest] = useState(initialManifest);
  const [savedManifest] = useState(initialManifest);
  const mediaUris = useMemo(
    () => createAuthoringMediaUris(savedManifest, resolveMediaAsset),
    [resolveMediaAsset, savedManifest],
  );
  const mediaStorage = useAuthoringMediaStorageHost({
    // The host extends the saved revision, so unsaved edits would be lost by an upload.
    executeCapability:
      resolveMediaAsset === undefined || manifest !== savedManifest ? undefined : executeCapability,
    onProjectStored,
  });
  useEffect(() => {
    if (
      projectId === undefined ||
      revisionId === undefined ||
      stateAdapter === undefined ||
      !isSerializableValue(initialManifest)
    )
      return;
    stateAdapter.set(
      ['workspace', 'authoring', projectId, revisionId, 'manifest'],
      initialManifest,
    );
  }, [initialManifest, projectId, revisionId, stateAdapter]);
  const updateManifest = useCallback(
    (updatedManifest: AppManifest) => {
      setManifest(updatedManifest);
      onManifestChange(updatedManifest);
    },
    [onManifestChange],
  );
  return (
    <View style={styles.frame}>
      {/* Keying by project and revision replaces the Runtime state only when its persisted source changes. */}
      <EmbeddedTargetRuntime
        authoringState={authoringState}
        manifest={manifest}
        mediaStorage={mediaStorage}
        mediaUris={mediaUris}
        projectId={projectId}
        resolveMediaAsset={resolveMediaAsset}
        revisionId={revisionId}
        stateAdapter={stateAdapter}
        onManifestChange={updateManifest}
        onSelectionChange={onSelectionChange}
      />
    </View>
  );
}

/*** Bind the published Expo media picker to Studio's trusted-host capability executor. */
function useAuthoringMediaStorageHost({
  executeCapability,
  onProjectStored,
}: {
  readonly executeCapability: RuntimeCapabilityExecutor | undefined;
  readonly onProjectStored: (project: unknown) => void;
}): AuthoringMediaStorageHost | undefined {
  const pending = useRef(false);
  const picker = useMemo(createExpoMediaPickerAdapter, []);
  return useMemo(
    () =>
      executeCapability === undefined
        ? undefined
        : {
            executeCapability,
            onProjectStored,
            pending,
            pickAsync: async (input) => picker.pick(input),
          },
    [executeCapability, onProjectStored, picker],
  );
}
