import { expect, test } from 'bun:test';

import { createFastifyApiServer, registerAuthorizedFastifyApiAsync } from '@ankhorage/api-fastify';

import manifest from '../../../ankh.manifest';
import type { StudioProjectAccess } from '../ports/StudioProjectAccess';

import { createStudioApiComposition } from './createStudioApiComposition';

const access: StudioProjectAccess = {
  beginAsync: () =>
    Promise.resolve({ ok: false, denial: { body: { error: 'unused' }, status: 401 } }),
};

test('registers the authorized Studio API through the canonical host without listening', async () => {
  const server = createFastifyApiServer({ logger: false });

  try {
    await registerAuthorizedFastifyApiAsync(server, createStudioApiComposition({ access }));
  } finally {
    await server.close();
  }
});

test('declares the same operations and handlers in the manifest as the host registers', () => {
  const declared = manifest.infra.apis?.['studio-workspace'];
  const { definition } = createStudioApiComposition({ access });

  if (declared?.origin !== 'internal') {
    throw new Error('Expected the internal Studio API manifest declaration.');
  }
  expect(declared.handlers).toEqual(definition.handlers);
  expect(summarizeOperations(declared.endpoints)).toEqual(
    summarizeOperations(definition.endpoints),
  );
});

/*** Reduce endpoints to the route contract that the manifest and host must share. */
function summarizeOperations(
  endpoints: Readonly<
    Record<
      string,
      Readonly<{
        operations: Readonly<Record<string, Readonly<{ intent: string; method?: string }>>>;
        path?: string;
      }>
    >
  >,
) {
  return Object.values(endpoints)
    .flatMap(({ operations, path }) =>
      Object.entries(operations).map(([id, { intent, method }]) => ({ id, intent, method, path })),
    )
    .sort((left, right) => left.id.localeCompare(right.id));
}
