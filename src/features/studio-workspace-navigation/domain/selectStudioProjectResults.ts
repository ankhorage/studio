import type { StudioResultSlots } from '@/types/studioResultSlots';

/***
 * Select the persisted project results that must outlive the routed chapter screen.
 *
 * Nothing is selected while a binding has cleared `openProject` or it belongs to another project.
 */
export function selectStudioProjectResults(
  projectId: string | undefined,
  resultSlots: StudioResultSlots | undefined,
): StudioResultSlots | undefined {
  const openProject = resultSlots?.openProject;
  if (
    projectId === undefined ||
    typeof openProject !== 'object' ||
    openProject === null ||
    Reflect.get(openProject, 'id') !== projectId
  )
    return undefined;
  const projectHistory = resultSlots?.projectHistory;
  return projectHistory === undefined ? { openProject } : { openProject, projectHistory };
}
