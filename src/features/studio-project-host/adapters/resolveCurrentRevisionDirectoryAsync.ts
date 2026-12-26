import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

import { resolveRevisionDirectory } from './resolveRevisionDirectory';

/*** Locate the materialized root of the project's current revision, if one is complete. */
export async function resolveCurrentRevisionDirectoryAsync(
  projectDirectory: string,
): Promise<string | undefined> {
  try {
    const revisionId = await readFile(join(projectDirectory, 'current'), 'utf8');
    const directory = resolveRevisionDirectory(projectDirectory, revisionId);
    return (await stat(join(directory, 'package.json'))).isFile() ? directory : undefined;
  } catch {
    return undefined;
  }
}
