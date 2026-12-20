import { type AppManifest, isSerializableValue, parseAppManifest } from '@ankhorage/contracts';
import { useManifestContext, useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Text } from '@ankhorage/zora';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

import type { EmbeddedTargetAuthoringState } from '@/types/embeddedTargetApplication';

import { createProjectAuthoringStateStore } from '../../domain/createProjectAuthoringStateStore';
import { readOpenProject } from '../../domain/readOpenProject';
import { EmbeddedTargetRuntime } from './EmbeddedTargetRuntime';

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
  const { resultSlots } = useRuntimeRendererConfig();
  const { stateAdapter } = useManifestContext();
  const openProject = readOpenProject(resultSlots?.openProject);
  const project = readEmbeddedTarget(
    preview,
    resultSlot,
    resultSlots?.[resultSlot ?? 'openProject'],
    openProject,
  );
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
      key={`${project.id}:${project.revisionId ?? ''}`}
      authoringState={resultSlot === undefined ? authoringState : { mode: 'preview' }}
      initialManifest={parsed.manifest}
      onManifestChange={resultSlot === undefined ? saveDraft : () => undefined}
      onSelectionChange={
        resultSlot === undefined ? authoringStateStore.setSelectedComponentId : () => undefined
      }
    />
  );
}

/*** Read a canonical target manifest from the selected project, immutable revision, or template artifact. */
function readEmbeddedTarget(
  preview: boolean,
  resultSlot: string | undefined,
  value: unknown,
  openProject: ReturnType<typeof readOpenProject>,
) {
  if (resultSlot === undefined) return openProject;
  const manifest = readField(value, 'manifest');
  if (preview)
    return manifest === undefined
      ? undefined
      : { id: 'template-preview', manifest, revisionId: undefined };
  const revisionId = readField(value, 'id');
  return openProject !== undefined && typeof revisionId === 'string' && manifest !== undefined
    ? { id: openProject.id, manifest, revisionId }
    : undefined;
}

/*** Read one field from an untrusted immutable revision response. */
function readField(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined;
}

/*** Keep inline edits in one live manifest until the existing save and reload flow replaces its source. */
function LiveEmbeddedTargetApplication({
  authoringState,
  initialManifest,
  onManifestChange,
  onSelectionChange,
}: {
  readonly authoringState: EmbeddedTargetAuthoringState;
  readonly initialManifest: AppManifest;
  readonly onManifestChange: (manifest: AppManifest) => void;
  readonly onSelectionChange: (componentId: string | undefined) => void;
}) {
  const [manifest, setManifest] = useState(initialManifest);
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
        onManifestChange={updateManifest}
        onSelectionChange={onSelectionChange}
      />
    </View>
  );
}
