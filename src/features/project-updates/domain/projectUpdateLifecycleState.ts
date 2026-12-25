import type { BindingValue } from '@ankhorage/contracts';

type LifecycleResult = BindingValue;
type ProjectUpdateResultKind = 'execution' | 'plan' | 'status' | 'verification';

export type ProjectUpdateLifecycleState = Readonly<{
  operationId: string;
  permissions: Readonly<{
    externalEffects: boolean;
    lifecycleScripts: boolean;
    ownerCode: boolean;
  }>;
  projectId: string;
  reviewed: boolean;
  execution?: LifecycleResult;
  plan?: LifecycleResult;
  planId?: string;
  status?: LifecycleResult;
  verification?: LifecycleResult;
}>;

/*** Own the current project's APM presentation state and reject responses from another project. */
export const projectUpdateLifecycleState = {
  create: (projectId: string): ProjectUpdateLifecycleState => ({
    operationId: '',
    permissions: DEFAULT_PERMISSIONS,
    projectId,
    reviewed: false,
  }),
  acceptResult: (
    state: ProjectUpdateLifecycleState,
    input: Readonly<{
      kind: ProjectUpdateResultKind;
      projectId: string;
      result: LifecycleResult | undefined;
    }>,
  ): ProjectUpdateLifecycleState =>
    input.result === undefined || state.projectId !== input.projectId
      ? state
      : acceptResult(state, input.kind, input.result),
  setOperationId: (
    state: ProjectUpdateLifecycleState,
    operationId: string,
  ): ProjectUpdateLifecycleState => ({ ...state, operationId }),
  setPermissions: (
    state: ProjectUpdateLifecycleState,
    permissions: ProjectUpdateLifecycleState['permissions'],
  ): ProjectUpdateLifecycleState => ({ ...state, permissions }),
  toggleReviewed: (state: ProjectUpdateLifecycleState): ProjectUpdateLifecycleState => ({
    ...state,
    reviewed: !state.reviewed,
  }),
};

const DEFAULT_PERMISSIONS: ProjectUpdateLifecycleState['permissions'] = Object.freeze({
  externalEffects: false,
  lifecycleScripts: false,
  ownerCode: false,
});

/*** Apply one owner result to the matching project while resetting review identity for a replacement plan. */
function acceptResult(
  state: ProjectUpdateLifecycleState,
  kind: ProjectUpdateResultKind,
  result: LifecycleResult,
): ProjectUpdateLifecycleState {
  if (kind !== 'plan') return { ...state, [kind]: result };
  return {
    ...state,
    plan: result,
    planId: readPlanId(result),
    reviewed: false,
  };
}

/*** Read the host-issued reviewed-plan identity without treating the descriptor itself as executable authority. */
function readPlanId(value: LifecycleResult): string | undefined {
  return isRecord(value) && typeof value.id === 'string' ? value.id : undefined;
}

/*** Check one serializable result record without importing APM into client presentation state. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
