import { use, useEffect } from 'react';

import { useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Badge } from '@ankhorage/zora/badge';
import { Text } from '@ankhorage/zora/text';
import { View } from '@ankhorage/zora/view';

import { readOpenProject } from '@/features/embedded-target-application/domain/readOpenProject';

import { readProjectName } from '../../domain/readProjectName';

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
  const revisionId = readOpenProject(openProject)?.revisionId;
  return projectName === undefined ? null : (
    <View align="center" direction="row" gap="s" wrap="wrap">
      <Text weight="semiBold">{`Projects / ${projectName} / ${chapter}`}</Text>
      {revisionId === undefined ? null : <Badge>{`Revision ${revisionId}`}</Badge>}
    </View>
  );
}
