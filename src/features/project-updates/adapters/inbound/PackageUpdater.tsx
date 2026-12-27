import { useCallback, useState } from 'react';

import type { BindingValue } from '@ankhorage/contracts';
import { useRuntimeRendererConfig } from '@ankhorage/runtime';

import { readOpenProject } from '../../../embedded-target-application/domain/readOpenProject';
import {
  type ProjectUpdateLifecycleState,
  projectUpdateLifecycleState,
} from '../../domain/projectUpdateLifecycleState';

import { ProjectUpdatePresentation } from './ProjectUpdatePresentation';

type LifecycleResult = ProjectUpdateLifecycleState['status'];

/*** Render the manifest-composed APM lifecycle for the currently open project through host capabilities. */
export function PackageUpdater() {
  const { resultSlots } = useRuntimeRendererConfig();
  const project = readOpenProject(resultSlots?.openProject);
  return project === undefined ? null : (
    <ProjectPackageUpdater
      key={project.id}
      projectId={project.id}
      projectLabel={[readProjectName(resultSlots?.openProject), project.revisionId]
        .filter((part) => part !== undefined)
        .join(' · ')}
    />
  );
}

/*** Render lifecycle state keyed to exactly one project so React discards old pending state on a project change. */
function ProjectPackageUpdater({
  projectId,
  projectLabel,
}: Readonly<{ projectId: string; projectLabel: string }>) {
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
    <ProjectUpdatePresentation
      canApply={canApply}
      projectLabel={projectLabel}
      state={state}
      onApply={() => void applyAsync()}
      onChange={setState}
      onInspect={() => void inspectAsync()}
      onPlan={() => void planAsync()}
      onRecover={() => void recoverAsync()}
      onVerify={() => void verifyAsync()}
    />
  );
}

/*** Read the persisted project name without trusting the record's shape. */
function readProjectName(value: unknown): string | undefined {
  const name = isRecord(value) ? value.name : undefined;
  return typeof name === 'string' && name !== '' ? name : undefined;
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
