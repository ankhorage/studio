import { useMemo, useSyncExternalStore } from 'react';

import { useManifestContext, useRuntimeRendererConfig } from '@ankhorage/runtime';
import { SegmentedControl } from '@ankhorage/zora/segmented-control';

import { createProjectAuthoringStateStore } from '../../domain/createProjectAuthoringStateStore';
import { readOpenProject } from '../../domain/readOpenProject';

/*** Switch the open project between Edit and Preview and show which mode is active. */
export function StudioAuthoringMode() {
  const { resultSlots } = useRuntimeRendererConfig();
  const { stateAdapter } = useManifestContext();
  const projectId = readOpenProject(resultSlots?.openProject)?.id;
  const store = useMemo(
    () => createProjectAuthoringStateStore(stateAdapter, projectId),
    [projectId, stateAdapter],
  );
  const { mode } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  if (projectId === undefined) return null;
  return (
    <SegmentedControl
      items={[
        { icon: { name: 'eye-outline' }, label: 'Preview', value: 'preview' },
        { icon: { name: 'create-outline' }, label: 'Edit', value: 'edit' },
      ]}
      presentation="icon-text"
      size="s"
      value={mode}
      onValueChange={(value) => store.setMode(value === 'edit' ? 'edit' : 'preview')}
    />
  );
}
