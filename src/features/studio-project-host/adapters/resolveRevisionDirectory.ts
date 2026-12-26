import { join } from 'node:path';

/*** Resolve the directory of one revision, refusing identities that would leave the workspace. */
export function resolveRevisionDirectory(projectDirectory: string, revisionId: string): string {
  if (!/^[a-z0-9][a-z0-9._-]*$/iu.test(revisionId))
    throw new Error('Revision identity is not a safe directory name.');
  return join(projectDirectory, 'revisions', revisionId);
}
