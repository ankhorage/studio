import { use, useEffect } from 'react';

import { useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Text } from '@ankhorage/zora/text';

import { StudioProjectResultsContext } from './StudioProjectResultsContext';

/*** Render the selected project context supplied by the owning Studio project loader. */
export function StudioProjectContext({ chapter }: { readonly chapter: string }) {
  const { resultSlots } = useRuntimeRendererConfig();
  const retainProjectResults = use(StudioProjectResultsContext);
  const projectName = readProjectName(resultSlots?.openProject);
  const openProject = resultSlots?.openProject;
  const projectHistory = resultSlots?.projectHistory;
  useEffect(() => {
    retainProjectResults({ openProject, projectHistory });
  }, [openProject, projectHistory, retainProjectResults]);
  return projectName === undefined ? null : <Text>{`Projects / ${projectName} / ${chapter}`}</Text>;
}

/*** Read the persisted project name, leaving the owner's not-found or error state intact when absent. */
function readProjectName(value: unknown): string | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const name: unknown = Reflect.get(value, 'name');
  return typeof name === 'string' && name !== '' ? name : undefined;
}
