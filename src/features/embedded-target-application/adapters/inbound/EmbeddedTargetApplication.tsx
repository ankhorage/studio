import { parseAppManifest } from '@ankhorage/contracts';
import { useManifestContext, useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Text } from '@ankhorage/zora';
import { useMemo, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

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
export function EmbeddedTargetApplication() {
  const { resultSlots } = useRuntimeRendererConfig();
  const { stateAdapter } = useManifestContext();
  const project = readOpenProject(resultSlots?.openProject);
  const parsed = useMemo(
    () => (project === undefined ? undefined : parseAppManifest(project.manifest)),
    [project],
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
    <View style={styles.frame}>
      {/* Keying by project gives every project its own Runtime state, theme and navigation. */}
      <EmbeddedTargetRuntime
        key={project.id}
        authoringState={authoringState}
        manifest={parsed.manifest}
        onSelectionChange={authoringStateStore.setSelectedComponentId}
      />
    </View>
  );
}
