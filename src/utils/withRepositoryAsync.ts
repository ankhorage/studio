import type { ProjectRepository } from '@ankhorage/projects';

import type {
  StudioProjectAction,
  StudioProjectScope,
  StudioProjectSession,
} from '@/features/studio-project-host/ports/StudioProjectAccess';
import type { StudioResponse } from '@/types/studioOperation';

import { thenAsync } from './thenAsync';

/*** Authorize one project action and scope a repository to exactly that grant. */
export async function withRepositoryAsync(
  session: StudioProjectSession,
  action: StudioProjectAction,
  scope: StudioProjectScope,
  next: (repository: ProjectRepository) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  return thenAsync(await session.authorizeAsync({ action, scope }), async (grant) =>
    thenAsync(await grant.openRepositoryAsync(), next),
  );
}
