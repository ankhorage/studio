import { expect, test } from 'bun:test';

import { projectUpdateLifecycleState } from './projectUpdateLifecycleState';

const plan = {
  id: 'plan-a',
  operation: 'plan',
  complete: true,
  blockers: [],
  schemaVersion: 2,
};

test('resets review, permissions and operation identity when the current project changes', () => {
  const reviewed = projectUpdateLifecycleState.toggleReviewed(
    projectUpdateLifecycleState.setOperationId(
      projectUpdateLifecycleState.setPermissions(projectUpdateLifecycleState.create('project-a'), {
        externalEffects: true,
        lifecycleScripts: true,
        ownerCode: true,
      }),
      'operation-a',
    ),
  );

  expect(projectUpdateLifecycleState.create('project-b')).toEqual({
    operationId: '',
    permissions: { externalEffects: false, lifecycleScripts: false, ownerCode: false },
    projectId: 'project-b',
    reviewed: false,
  });
  expect(reviewed).toMatchObject({
    operationId: 'operation-a',
    permissions: { externalEffects: true, lifecycleScripts: true, ownerCode: true },
    projectId: 'project-a',
    reviewed: true,
  });
});

test('rejects stale project results and resets review when replacing the reviewed plan', () => {
  const reviewed = projectUpdateLifecycleState.toggleReviewed(
    projectUpdateLifecycleState.acceptResult(projectUpdateLifecycleState.create('project-a'), {
      kind: 'plan',
      projectId: 'project-a',
      result: plan,
    }),
  );
  const stale = projectUpdateLifecycleState.acceptResult(reviewed, {
    kind: 'execution',
    projectId: 'project-b',
    result: { operation: 'apply', operationId: 'operation-b', status: 'completed' },
  });
  const replacement = projectUpdateLifecycleState.acceptResult(reviewed, {
    kind: 'plan',
    projectId: 'project-a',
    result: { ...plan, id: 'plan-a-next' },
  });

  expect(stale).toBe(reviewed);
  expect(replacement).toMatchObject({ planId: 'plan-a-next', reviewed: false });
});
