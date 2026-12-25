import { useCallback, useState } from 'react';

import type { BindingValue } from '@ankhorage/contracts';
import { useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Button } from '@ankhorage/zora/button';
import { Card } from '@ankhorage/zora/card';
import { Text } from '@ankhorage/zora/text';
import { TextInput } from '@ankhorage/zora/text-input';
import { View } from '@ankhorage/zora/view';

import { readOpenProject } from '../../../embedded-target-application/domain/readOpenProject';
import {
  type ProjectUpdateLifecycleState,
  projectUpdateLifecycleState,
} from '../../domain/projectUpdateLifecycleState';

type LifecycleResult = ProjectUpdateLifecycleState['status'];

/*** Render the manifest-composed APM lifecycle for the currently open project through host capabilities. */
export function PackageUpdater() {
  const { resultSlots } = useRuntimeRendererConfig();
  const project = readOpenProject(resultSlots?.openProject);
  return project === undefined ? null : (
    <ProjectPackageUpdater key={project.id} projectId={project.id} />
  );
}

/*** Render lifecycle state keyed to exactly one project so React discards old pending state on a project change. */
function ProjectPackageUpdater({ projectId }: Readonly<{ projectId: string }>) {
  const { executeCapability } = useRuntimeRendererConfig();
  const [state, setState] = useState(() => projectUpdateLifecycleState.create(projectId));

  const executeAsync = useCallback(
    async (
      capability: `${string}.${string}`,
      input: BindingValue,
    ): Promise<LifecycleResult | undefined> => {
      if (executeCapability === undefined)
        return { diagnostics: [{ message: 'Host unavailable.' }] };
      const result = await executeCapability({ capability, input });
      return result.ok
        ? result.data
        : { diagnostics: result.diagnostics.map(({ message }) => message) };
    },
    [executeCapability],
  );

  const inspectAsync = useCallback(async () => {
    const result = await executeAsync('api.studio-workspace.apm.status', { projectId });
    setState((current) =>
      projectUpdateLifecycleState.acceptResult(current, { kind: 'status', projectId, result }),
    );
  }, [executeAsync, projectId]);

  const planAsync = useCallback(async () => {
    const result = await executeAsync('api.studio-workspace.apm.plan', {
      body: { availability: 'offline', policy: { dependencyUpdates: 'safe' } },
      projectId,
    });
    setState((current) =>
      projectUpdateLifecycleState.acceptResult(current, { kind: 'plan', projectId, result }),
    );
  }, [executeAsync, projectId]);

  const applyAsync = useCallback(async () => {
    if (state.planId === undefined || !state.reviewed || !isExecutablePlan(state.plan)) return;
    const result = await executeAsync('api.studio-workspace.apm.apply', {
      body: { mode: 'start', permissions: state.permissions, planId: state.planId },
      projectId,
    });
    setState((current) => {
      const next = projectUpdateLifecycleState.acceptResult(current, {
        kind: 'execution',
        projectId,
        result,
      });
      return next === current || result === undefined
        ? next
        : projectUpdateLifecycleState.setOperationId(
            next,
            readOperationId(result) ?? next.operationId,
          );
    });
  }, [executeAsync, projectId, state]);

  const recoverAsync = useCallback(async () => {
    if (state.operationId.trim() === '') return;
    const result = await executeAsync('api.studio-workspace.apm.apply', {
      body: { mode: 'resume', operationId: state.operationId, permissions: state.permissions },
      projectId,
    });
    setState((current) =>
      projectUpdateLifecycleState.acceptResult(current, {
        kind: 'execution',
        projectId,
        result,
      }),
    );
  }, [executeAsync, projectId, state.operationId, state.permissions]);

  const verifyAsync = useCallback(async () => {
    if (state.operationId.trim() === '') return;
    const result = await executeAsync('api.studio-workspace.apm.verify', {
      body: { operationId: state.operationId },
      projectId,
    });
    setState((current) =>
      projectUpdateLifecycleState.acceptResult(current, {
        kind: 'verification',
        projectId,
        result,
      }),
    );
  }, [executeAsync, projectId, state.operationId]);
  const canApply = state.plan !== undefined && state.reviewed && isExecutablePlan(state.plan);
  return (
    <Card
      description="Inspect, review, apply, recover and verify the existing materialized project through APM."
      title="Package Updater"
    >
      <View gap="sm">
        <Button onPress={() => void inspectAsync()}>Inspect updates</Button>
        <Button variant="outline" onPress={() => void planAsync()}>
          Review plan
        </Button>
        <Result label="Status" value={state.status} />
        <Result label="Reviewed plan" value={state.plan} />
        <Button
          disabled={state.plan === undefined}
          variant="outline"
          onPress={() => setState((current) => projectUpdateLifecycleState.toggleReviewed(current))}
        >
          {state.reviewed ? 'Plan reviewed' : 'Confirm plan review'}
        </Button>
        <PermissionControls
          permissions={state.permissions}
          onChange={(permissions) =>
            setState((current) => projectUpdateLifecycleState.setPermissions(current, permissions))
          }
        />
        <Button disabled={!canApply} onPress={() => void applyAsync()}>
          Apply reviewed plan
        </Button>
        <TextInput
          accessibilityLabel="APM operation ID"
          placeholder="APM operation ID"
          value={state.operationId}
          onChangeText={(operationId) =>
            setState((current) => projectUpdateLifecycleState.setOperationId(current, operationId))
          }
        />
        <Button
          disabled={state.operationId.trim() === ''}
          variant="outline"
          onPress={() => void recoverAsync()}
        >
          Resume recovery
        </Button>
        <Button
          disabled={state.operationId.trim() === ''}
          variant="outline"
          onPress={() => void verifyAsync()}
        >
          Verify operation
        </Button>
        <Result label="Execution and recovery" value={state.execution} />
        <Result label="Verification" value={state.verification} />
      </View>
    </Card>
  );
}

/*** Render owner results verbatim as structured evidence rather than synthesizing lifecycle claims. */
function Result({ label, value }: Readonly<{ label: string; value: LifecycleResult }>) {
  return value === undefined ? null : <Text>{`${label}: ${JSON.stringify(value)}`}</Text>;
}

/*** Render the three explicit APM execution permissions without inferring approval from the plan. */
function PermissionControls({
  onChange,
  permissions,
}: Readonly<{
  permissions: ProjectUpdateLifecycleState['permissions'];
  onChange: (permissions: ProjectUpdateLifecycleState['permissions']) => void;
}>) {
  return (
    <View gap="xs">
      <Text>Explicit execution permissions</Text>
      <Button
        variant="outline"
        onPress={() => onChange({ ...permissions, ownerCode: !permissions.ownerCode })}
      >
        {`Owner code: ${permissions.ownerCode ? 'allowed' : 'not allowed'}`}
      </Button>
      <Button
        variant="outline"
        onPress={() =>
          onChange({ ...permissions, lifecycleScripts: !permissions.lifecycleScripts })
        }
      >
        {`Lifecycle scripts: ${permissions.lifecycleScripts ? 'allowed' : 'not allowed'}`}
      </Button>
      <Button
        variant="outline"
        onPress={() => onChange({ ...permissions, externalEffects: !permissions.externalEffects })}
      >
        {`External effects: ${permissions.externalEffects ? 'allowed' : 'not allowed'}`}
      </Button>
    </View>
  );
}

/*** Require APM's complete, blocker-free reviewed plan before enabling the apply control. */
function isExecutablePlan(value: LifecycleResult): boolean {
  return (
    isRecord(value) &&
    value.operation === 'plan' &&
    value.complete === true &&
    Array.isArray(value.blockers) &&
    value.blockers.length === 0
  );
}

/*** Read the durable owner operation identifier from a structured execution result. */
function readOperationId(value: LifecycleResult): string | undefined {
  if (!isRecord(value)) return undefined;
  const { operationId } = value;
  return typeof operationId === 'string' ? operationId : undefined;
}

/*** Check one serializable result record without importing APM into the client presentation. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
