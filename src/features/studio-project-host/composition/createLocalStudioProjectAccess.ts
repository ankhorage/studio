import { mkdir, stat } from 'node:fs/promises';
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
    resolveMaterializedProjectRootAsync: async (projectId) => {
      const targetDirectory = join(input.materializedDirectory, projectId);
      try {
        const packageManifest = await stat(join(targetDirectory, 'package.json'));
        return packageManifest.isFile()
          ? { ok: true, value: targetDirectory }
          : { ok: false, denial: unavailableMaterialization };
      } catch {
        return { ok: false, denial: unavailableMaterialization };
      }
    },
    createMaterializer: createStudioProjectMaterializer,
  };
  return { beginAsync: () => allow(session) };
}

const unavailableMaterialization = {
  status: 503,
  body: { error: 'project_update_unavailable' },
} as const;
