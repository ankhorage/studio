import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import {
  createFastifyApiServer,
  registerAuthorizedFastifyApiAsync,
  registerFastifyCorsAsync,
} from '@ankhorage/api-fastify';
import { createProjectRepositoryLocalAsync } from '@ankhorage/projects';

import { createLocalStudioProjectAccess } from './features/studio-project-host/composition/createLocalStudioProjectAccess';
import { createStudioApiComposition } from './features/studio-project-host/composition/createStudioApiComposition';

/*** Start the local Studio API through the canonical API and Fastify composition. */
async function startStudioApiAsync(): Promise<void> {
  const dataDirectory = join(process.cwd(), '.studio-data');
  const materializedDirectory = join(dataDirectory, 'materialized');
  await mkdir(dataDirectory, { recursive: true, mode: 0o700 });
  await mkdir(materializedDirectory, { recursive: true, mode: 0o700 });

  const repository = await createProjectRepositoryLocalAsync({ directory: dataDirectory });
  const server = createFastifyApiServer({ logger: true });
  await registerFastifyCorsAsync(server, {
    origin: ['http://localhost:8081', 'http://127.0.0.1:8081'],
    methods: ['GET', 'POST', 'PUT', 'OPTIONS'],
  });
  await registerAuthorizedFastifyApiAsync(
    server,
    createStudioApiComposition({
      access: createLocalStudioProjectAccess({ materializedDirectory, repository }),
      authorizeAsync: authorizeLocalStudioWorkspace,
    }),
  );

  await server.listen({ host: '127.0.0.1', port: 3333 });
  console.info('Studio API listening on http://127.0.0.1:3333');
}

/*** Authorize the loopback-only Studio workspace; production hosts require their own policy. */
function authorizeLocalStudioWorkspace(): true {
  return true;
}

void startStudioApiAsync();
