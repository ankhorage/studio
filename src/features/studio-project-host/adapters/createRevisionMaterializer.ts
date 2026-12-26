import { mkdir, mkdtemp, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { ProjectMaterializer } from '@ankhorage/projects';

import { resolveRevisionDirectory } from './resolveRevisionDirectory';

/***
 * Materialize each immutable revision into its own directory of one local project workspace. An
 * existing revision directory is selected again as it is, keeping its applied updates.
 */
export function createRevisionMaterializer(
  projectDirectory: string,
  createMaterializer: (targetDirectory: string) => ProjectMaterializer,
): ProjectMaterializer {
  return {
    materializeAsync: async (input) => {
      const target = resolveRevisionDirectory(projectDirectory, input.revision.id);
      if (!(await isDirectoryAsync(target))) {
        await publishAsync(projectDirectory, target, async (staging) =>
          createMaterializer(staging).materializeAsync(input),
        );
      }
      await selectAsync(projectDirectory, input.revision.id);
    },
  };
}

/*** Build in a private staging directory, so a revision directory exists only once complete. */
async function publishAsync(
  projectDirectory: string,
  target: string,
  buildAsync: (staging: string) => Promise<unknown>,
): Promise<void> {
  const staging = await mkdtemp(join(projectDirectory, '.staging-'));
  try {
    await buildAsync(staging);
    await mkdir(join(target, '..'), { recursive: true, mode: 0o700 });
    await rename(staging, target).catch(async (error: unknown) => {
      // A concurrent request may have published the same immutable revision first.
      if (!(await isDirectoryAsync(target))) throw error;
    });
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

/*** Atomically record the most recently materialized revision as the project's current one. */
async function selectAsync(projectDirectory: string, revisionId: string): Promise<void> {
  const pending = await mkdtemp(join(projectDirectory, '.current-'));
  try {
    await writeFile(join(pending, 'current'), revisionId);
    await rename(join(pending, 'current'), join(projectDirectory, 'current'));
  } finally {
    await rm(pending, { recursive: true, force: true });
  }
}

/*** Check whether a path is an existing directory. */
async function isDirectoryAsync(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}
