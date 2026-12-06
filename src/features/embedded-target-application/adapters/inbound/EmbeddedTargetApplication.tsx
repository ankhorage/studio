import { type AppManifest, parseAppManifest } from '@ankhorage/contracts';
import { useManifestContext, useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Text } from '@ankhorage/zora';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

import type {
  EmbeddedTargetAuthoringState,
  EmbeddedTargetSelection,
} from '@/types/embeddedTargetApplication';

import { createProjectAuthoringStateStore } from '../../domain/createProjectAuthoringStateStore';
import { readOpenProject } from '../../domain/readOpenProject';
import { EmbeddedTargetRuntime } from './EmbeddedTargetRuntime';
import { ManifestPropertiesInspector } from './ManifestPropertiesInspector';

const styles = StyleSheet.create({
  frame: { flex: 1, gap: 12, minHeight: 0, overflow: 'hidden' },
  target: { flex: 1, minHeight: 0 },
});

/***
 * Render the persisted application of the open project inside Studio's manifest-driven workspace.
 *
 * The project is read from the destination screen's `openProject` loader result instead of a bound
 * prop, because Runtime resolves media references in props and would rewrite the target's own manifest.
 */
export function EmbeddedTargetApplication({
  flex,
  minHeight,
}: {
  readonly flex?: number;
  readonly minHeight?: number;
}) {
  const { resultSlots } = useRuntimeRendererConfig();
  const { stateAdapter } = useManifestContext();
  const project = readOpenProject(resultSlots?.openProject);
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

  if (project === undefined || parsed === undefined) return null;
  if (!parsed.ok) return <Text>{`The project manifest is invalid: ${parsed.message}`}</Text>;

  return (
    <LiveEmbeddedTargetApplication
      key={`${project.id}:${project.revisionId ?? ''}`}
      authoringState={authoringState}
      flex={flex}
      initialManifest={parsed.manifest}
      minHeight={minHeight}
      projectId={project.id}
      onSelectionChange={authoringStateStore.setSelection}
    />
  );
}

/*** Retain one project's live manifest while source reloads establish a new editing session. */
function LiveEmbeddedTargetApplication({
  authoringState,
  flex,
  initialManifest,
  minHeight,
  projectId,
  onSelectionChange,
}: {
  readonly authoringState: EmbeddedTargetAuthoringState;
  readonly flex?: number;
  readonly initialManifest: AppManifest;
  readonly projectId: string;
  readonly minHeight?: number;
  readonly onSelectionChange: (selection: EmbeddedTargetSelection | undefined) => void;
}) {
  const [manifest, setManifest] = useState(initialManifest);
  const [renderedScreenId, setRenderedScreenId] = useState<string>();
  return (
    <View style={[styles.frame, { flex, minHeight }]}>
      {authoringState.mode === 'edit' ? (
        <ManifestPropertiesInspector
          manifest={manifest}
          renderedScreenId={renderedScreenId}
          selection={authoringState.selection}
          onManifestChange={setManifest}
        />
      ) : null}
      {/* Keying by project gives every project its own Runtime state, theme and navigation. */}
      <View style={styles.target}>
        <EmbeddedTargetRuntime
          key={projectId}
          authoringState={authoringState}
          manifest={manifest}
          onSelectionChange={onSelectionChange}
          onRenderedScreenChange={setRenderedScreenId}
        />
      </View>
    </View>
  );
}
