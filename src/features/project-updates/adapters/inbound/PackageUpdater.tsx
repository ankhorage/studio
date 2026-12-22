import type { BindingValue } from '@ankhorage/contracts';
import { useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Button } from '@ankhorage/zora/button';
import { Card } from '@ankhorage/zora/card';
import { Text } from '@ankhorage/zora/text';
import { TextInput } from '@ankhorage/zora/text-input';
import { View } from '@ankhorage/zora/view';
import { useCallback, useState } from 'react';

import { readOpenProject } from '../../../embedded-target-application/domain/readOpenProject';

type LifecycleResult = BindingValue;

/*** Render the manifest-composed APM lifecycle for the currently open project through host capabilities. */
export function PackageUpdater() {
  const { executeCapability, resultSlots } = useRuntimeRendererConfig();
  const project = readOpenProject(resultSlots?.openProject);
  const [status, setStatus] = useState<LifecycleResult>();
  const [plan, setPlan] = useState<BindingValue>();
  const [execution, setExecution] = useState<LifecycleResult>();
  const [verification, setVerification] = useState<LifecycleResult>();
  const [operationId, setOperationId] = useState('');
  const [reviewed, setReviewed] = useState(false);
  const [permissions, setPermissions] = useState(DEFAULT_PERMISSIONS);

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
    if (project === undefined) return;
    setStatus(await executeAsync('api.studio-workspace.apm.status', { projectId: project.id }));
  }, [executeAsync, project]);

  const planAsync = useCallback(async () => {
    if (project === undefined) return;
    const result = await executeAsync('api.studio-workspace.apm.plan', {
      body: { availability: 'offline', policy: { dependencyUpdates: 'safe' } },
      projectId: project.id,
    });
    if (result !== undefined) setPlan(result);
    setReviewed(false);
  }, [executeAsync, project]);

  const applyAsync = useCallback(async () => {
    if (project === undefined || plan === undefined || !reviewed || !isExecutablePlan(plan)) return;
    const result = await executeAsync('api.studio-workspace.apm.apply', {
      body: { permissions, plan },
      projectId: project.id,
    });
    if (result !== undefined) {
      setExecution(result);
      setOperationId(readOperationId(result) ?? operationId);
    }
  }, [executeAsync, operationId, permissions, plan, project, reviewed]);

  const recoverAsync = useCallback(async () => {
    if (project === undefined || operationId.trim() === '') return;
    const result = await executeAsync('api.studio-workspace.apm.recover', {
      body: { operationId, permissions },
      projectId: project.id,
    });
    if (result !== undefined) setExecution(result);
  }, [executeAsync, operationId, permissions, project]);

  const verifyAsync = useCallback(async () => {
    if (project === undefined || operationId.trim() === '') return;
    const result = await executeAsync('api.studio-workspace.apm.verify', {
      body: { operationId },
      projectId: project.id,
    });
    if (result !== undefined) setVerification(result);
  }, [executeAsync, operationId, project]);

  if (project === undefined) return null;
  const canApply = plan !== undefined && reviewed && isExecutablePlan(plan);
  return (
    <Card
      description="Inspect, review, apply, recover and verify the existing materialized project through APM."
      title="Package Updater"
    >
      <View gap="sm">
        <Button onPress={() => void inspectAsync()}>Inspect updates</Button>
        <Button onPress={() => void planAsync()} variant="outline">
          Review plan
        </Button>
        <Result label="Status" value={status} />
        <Result label="Reviewed plan" value={plan} />
        <Button
          disabled={plan === undefined}
          onPress={() => setReviewed((value) => !value)}
          variant="outline"
        >
          {reviewed ? 'Plan reviewed' : 'Confirm plan review'}
        </Button>
        <PermissionControls permissions={permissions} onChange={setPermissions} />
        <Button disabled={!canApply} onPress={() => void applyAsync()}>
          Apply reviewed plan
        </Button>
        <TextInput
          accessibilityLabel="APM operation ID"
          onChangeText={setOperationId}
          placeholder="APM operation ID"
          value={operationId}
        />
        <Button
          disabled={operationId.trim() === ''}
          onPress={() => void recoverAsync()}
          variant="outline"
        >
          Resume recovery
        </Button>
        <Button
          disabled={operationId.trim() === ''}
          onPress={() => void verifyAsync()}
          variant="outline"
        >
          Verify operation
        </Button>
        <Result label="Execution and recovery" value={execution} />
        <Result label="Verification" value={verification} />
      </View>
    </Card>
  );
}

const DEFAULT_PERMISSIONS: Readonly<{
  externalEffects: boolean;
  lifecycleScripts: boolean;
  ownerCode: boolean;
}> = Object.freeze({
  externalEffects: false,
  lifecycleScripts: false,
  ownerCode: false,
});

/*** Render owner results verbatim as structured evidence rather than synthesizing lifecycle claims. */
function Result({ label, value }: Readonly<{ label: string; value: LifecycleResult | undefined }>) {
  return value === undefined ? null : <Text>{`${label}: ${JSON.stringify(value)}`}</Text>;
}

/*** Render the three explicit APM execution permissions without inferring approval from the plan. */
function PermissionControls({
  onChange,
  permissions,
}: Readonly<{
  onChange: (permissions: typeof DEFAULT_PERMISSIONS) => void;
  permissions: typeof DEFAULT_PERMISSIONS;
}>) {
  return (
    <View gap="xs">
      <Text>Explicit execution permissions</Text>
      <Button
        onPress={() => onChange({ ...permissions, ownerCode: !permissions.ownerCode })}
        variant="outline"
      >
        {`Owner code: ${permissions.ownerCode ? 'allowed' : 'not allowed'}`}
      </Button>
      <Button
        onPress={() =>
          onChange({ ...permissions, lifecycleScripts: !permissions.lifecycleScripts })
        }
        variant="outline"
      >
        {`Lifecycle scripts: ${permissions.lifecycleScripts ? 'allowed' : 'not allowed'}`}
      </Button>
      <Button
        onPress={() => onChange({ ...permissions, externalEffects: !permissions.externalEffects })}
        variant="outline"
      >
        {`External effects: ${permissions.externalEffects ? 'allowed' : 'not allowed'}`}
      </Button>
    </View>
  );
}

/*** Require APM's complete, blocker-free reviewed plan before enabling the apply control. */
function isExecutablePlan(value: BindingValue): boolean {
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
