import { afterEach, expect, test } from 'bun:test';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createRevisionMaterializer } from '../adapters/createRevisionMaterializer';

import { createLocalStudioProjectAccess } from './createLocalStudioProjectAccess';

const directories: string[] = [];

afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

test('materializes further revisions without touching earlier ones', async () => {
  const { projectDirectory, rootAsync, revisionRootAsync, materializeAsync } =
    await createWorkspaceAsync();

  await materializeAsync('revision-1');
  const first = await rootAsync();
  await writeFile(join(first, 'applied-update'), 'kept');
  await materializeAsync('revision-2');
  expect(await rootAsync()).toBe(join(projectDirectory, 'revisions', 'revision-2'));
  expect(await revisionRootAsync('revision-1')).toBe(first);

  await materializeAsync('revision-1');
  expect(await rootAsync()).toBe(first);
  expect(await readFile(join(first, 'applied-update'), 'utf8')).toBe('kept');
});

test('publishes nothing when a materialization fails', async () => {
  const { projectDirectory, rootAsync, materializeAsync } = await createWorkspaceAsync();
  await materializeAsync('revision-1');
  const current = await rootAsync();

  const failure = new Error('generation failed');
  expect(await materializeAsync('revision-2', failure).catch((error: unknown) => error)).toBe(
    failure,
  );

  expect(await rootAsync()).toBe(current);
  expect(await readdir(join(projectDirectory, 'revisions'))).toEqual(['revision-1']);
  expect((await readdir(projectDirectory)).sort()).toEqual(['current', 'revisions']);
});

/*** Compose a local workspace whose generator only writes a package manifest. */
async function createWorkspaceAsync() {
  const materializedDirectory = await mkdtemp(join(tmpdir(), 'studio-materialized-'));
  directories.push(materializedDirectory);
  const access = createLocalStudioProjectAccess({
    materializedDirectory,
    repository: {} as never,
  });
  const session = await access.beginAsync({} as never);
  if (!session.ok) throw new Error('Session refused.');
  const allocateAsync = async () => {
    const workspace = await session.value.allocateWorkspaceAsync('demo');
    if (!workspace.ok) throw new Error('Workspace refused.');
    return workspace.value;
  };
  return {
    projectDirectory: join(materializedDirectory, 'demo'),
    rootAsync: async () => {
      const root = await session.value.resolveMaterializedProjectRootAsync('demo');
      if (!root.ok) throw new Error('No materialized root.');
      return root.value;
    },
    revisionRootAsync: async (revisionId: string) => {
      const root = await session.value.resolveMaterializedRevisionRootAsync('demo', revisionId);
      if (!root.ok) throw new Error('No exact materialized revision.');
      return root.value;
    },
    materializeAsync: async (revisionId: string, failure?: Error) => {
      const materializer = createRevisionMaterializer(await allocateAsync(), (target) => ({
        materializeAsync: async () => {
          await writeFile(join(target, 'package.json'), '{}');
          if (failure !== undefined) throw failure;
        },
      }));
      await materializer.materializeAsync({ project: {}, revision: { id: revisionId } } as never);
    },
  };
}
