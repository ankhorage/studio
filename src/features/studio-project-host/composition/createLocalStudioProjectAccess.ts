import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import type { ProjectRepository } from '@ankhorage/projects';

import type {
  StudioAccessResult,
  StudioProjectAccess,
  StudioProjectGrant,
  StudioProjectSession,
} from '../ports/StudioProjectAccess';
import { createStudioProjectMaterializer } from './createStudioProjectMaterializer';

/*** Wrap a value as an allowed access result. */
function allow<T>(value: T): Promise<StudioAccessResult<T>> {
  return Promise.resolve({ ok: true, value });
}

/*** Compose the loopback-only local workspace: one local repository and per-project directories. */
export function createLocalStudioProjectAccess(
  input: Readonly<{ materializedDirectory: string; repository: ProjectRepository }>,
): StudioProjectAccess {
  const grant: StudioProjectGrant = { openRepositoryAsync: () => allow(input.repository) };
  const session: StudioProjectSession = {
    authorizeAsync: () => allow(grant),
    authorizeMaterializationAsync: () => allow(true as const),
    allocateWorkspaceAsync: async (projectId) => {
      const targetDirectory = join(input.materializedDirectory, projectId);
      await mkdir(targetDirectory, { mode: 0o700 });
      return { ok: true, value: targetDirectory };
    },
    createMaterializer: createStudioProjectMaterializer,
  };
  return { beginAsync: () => allow(session) };
}
