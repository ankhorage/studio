import { parseAppManifest } from '@ankhorage/contracts';
import { useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Text } from '@ankhorage/zora';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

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
  const project = readOpenProject(resultSlots?.openProject);
  const parsed = useMemo(
    () => (project === undefined ? undefined : parseAppManifest(project.manifest)),
    [project],
  );

  if (project === undefined || parsed === undefined) return null;
  if (!parsed.ok) return <Text>{`The project manifest is invalid: ${parsed.message}`}</Text>;

  return (
    <View style={styles.frame}>
      {/* Keying by project gives every project its own Runtime state, theme and navigation. */}
      <EmbeddedTargetRuntime key={project.id} manifest={parsed.manifest} />
    </View>
  );
}
