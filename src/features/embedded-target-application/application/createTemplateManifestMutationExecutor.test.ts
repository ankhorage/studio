import type { AppManifest } from '@ankhorage/contracts';
import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';

import { createTemplateManifestMutationExecutor } from './createTemplateManifestMutationExecutor';

const projectId = 'studio-project';
const revisionId = 'revision-1';

test('delegates supported Templates manifest mutations through the active project draft', async () => {
  const updated: AppManifest[] = [];
  const execute = createExecutor(manifest, updated);

  expect(
    await execute({
      capability: 'templates.manifest.instance-property.update',
      input: request({
        nodeId: 'create-project',
        property: 'children',
        screenId: 'studio-workspace',
        value: 'Create a new project',
      }),
    }),
  ).toEqual({ data: null, ok: true });
  expect(updated.at(-1)?.screens['studio-workspace'].root).not.toBe(
    manifest.screens['studio-workspace'].root,
  );

  const afterProperty = updated.at(-1);
  if (afterProperty === undefined) throw new Error('Expected an updated manifest.');
  const existingActions = afterProperty.dataBindings?.['create-project']?.events?.press.length ?? 0;
  const append = createExecutor(afterProperty, updated);
  await append({
    capability: 'templates.manifest.binding.event.append',
    input: request({
      binding: { target: { capability: 'navigator.navigate' } },
      eventName: 'press',
      nodeId: 'create-project',
      screenId: 'studio-workspace',
    }),
  });
  expect(updated.at(-1)?.dataBindings?.['create-project']?.events?.press).toHaveLength(
    existingActions + 1,
  );

  const afterAppend = updated.at(-1);
  if (afterAppend === undefined) throw new Error('Expected an updated manifest.');
  const remove = createExecutor(afterAppend, updated);
  await remove({
    capability: 'templates.manifest.binding.event.remove',
    input: request({
      eventName: 'press',
      index: existingActions,
      nodeId: 'create-project',
      screenId: 'studio-workspace',
    }),
  });
  expect(updated.at(-1)?.dataBindings?.['create-project']?.events?.press).toHaveLength(
    existingActions,
  );
});

test('rejects stale authority and invalid owner mutations without writing the draft', async () => {
  const updated: AppManifest[] = [];
  const execute = createExecutor(manifest, updated);

  expect(
    await execute({
      capability: 'templates.manifest.screen.remove',
      input: { projectId, revisionId: 'stale', screenId: 'studio-workspace' },
    }),
  ).toMatchObject({ ok: false });
  expect(
    await execute({
      capability: 'templates.manifest.screen.remove',
      input: request({ screenId: 'studio-workspace' }),
    }),
  ).toMatchObject({ ok: false });
  expect(updated).toEqual([]);
});

/*** Create the Studio-only executor with a capture port that represents its existing live-draft write. */
function createExecutor(manifestValue: AppManifest, updated: AppManifest[]) {
  return createTemplateManifestMutationExecutor({
    manifest: manifestValue,
    onManifestChange: (next) => updated.push(next),
    projectId,
    revisionId,
  });
}

/*** Add the active project and loaded revision proof required by the host execution boundary. */
function request(payload: Readonly<Record<string, unknown>>) {
  return { ...payload, projectId, revisionId };
}
