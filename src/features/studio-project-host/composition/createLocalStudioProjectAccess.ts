import { mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

import type { ProjectRepository } from '@ankhorage/projects';

import { createRevisionMaterializer } from '../adapters/createRevisionMaterializer';
import { resolveCurrentRevisionDirectoryAsync } from '../adapters/resolveCurrentRevisionDirectoryAsync';
import { resolveRevisionDirectory } from '../adapters/resolveRevisionDirectory';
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
      const projectDirectory = join(input.materializedDirectory, projectId);
      await mkdir(projectDirectory, { recursive: true, mode: 0o700 });
      return { ok: true, value: projectDirectory };
    },
    resolveMaterializedProjectRootAsync: async (projectId) => {
      const directory = await resolveCurrentRevisionDirectoryAsync(
        join(input.materializedDirectory, projectId),
      );
      return directory === undefined
        ? { ok: false, denial: unavailableMaterialization }
        : { ok: true, value: directory };
    },
    resolveMaterializedRevisionRootAsync: async (projectId, revisionId) => {
      try {
        const directory = resolveRevisionDirectory(
          join(input.materializedDirectory, projectId),
          revisionId,
        );
        return (await stat(join(directory, 'package.json'))).isFile()
          ? { ok: true, value: directory }
          : { ok: false, denial: unavailableMaterialization };
      } catch {
        return { ok: false, denial: unavailableMaterialization };
      }
    },
    createMaterializer: (projectDirectory) =>
      createRevisionMaterializer(projectDirectory, createStudioProjectMaterializer),
  };
  return { beginAsync: () => allow(session) };
}

const unavailableMaterialization = {
  status: 503,
  body: { error: 'project_update_unavailable' },
} as const;
