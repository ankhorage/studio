import {
  applyProjectAsync,
  planProjectAsync,
  statusProjectAsync,
  verifyProjectAsync,
} from '@ankhorage/apm/node';
import type {
  ApmApplyPermissions,
  ApmPlanPolicyInput,
  ApmPlanResult,
  ApmStatusAvailabilityMode,
} from '@ankhorage/apm/types';
import { projects } from '@ankhorage/projects';

import { isCanonicalProjectId } from '../../../studio-project-host/domain/projectResources';
import type {
  StudioApiRequest,
  StudioProjectAccess,
  StudioProjectAction,
  StudioProjectSession,
} from '../../../studio-project-host/ports/StudioProjectAccess';

type StudioResponse = Readonly<{ body: unknown; status?: number }>;
type ProjectUpdateContext = Readonly<{ rootPath: string }>;

/*** Create Studio host handlers that compose the released APM lifecycle for an existing project. */
export function createProjectUpdateOperationHandlers(access: StudioProjectAccess) {
  return {
    'apm.status': async (request: StudioApiRequest) =>
      withProjectUpdateContextAsync(access, request, 'project-updates.inspect', async (context) => {
        const availability = readAvailability(request.query?.availability);
        return availability === null
          ? invalidRequest()
          : { body: await statusProjectAsync({ rootPath: context.rootPath, ...availability }) };
      }),
    'apm.plan': async (request: StudioApiRequest) =>
      withProjectUpdateContextAsync(access, request, 'project-updates.review', async (context) => {
        const input = readPlanInput(request.body);
        return input === undefined
          ? invalidRequest()
          : { body: await planProjectAsync({ rootPath: context.rootPath, ...input }) };
      }),
    'apm.apply': async (request: StudioApiRequest) =>
      withProjectUpdateContextAsync(access, request, 'project-updates.apply', async (context) => {
        const input = readApplyInput(request.body, context.rootPath);
        if (input === undefined) return invalidRequest();
        const result = await applyProjectAsync(input);
        return { body: result, ...(result.status === 'completed' ? {} : { status: 409 }) };
      }),
    'apm.verify': async (request: StudioApiRequest) =>
      withProjectUpdateContextAsync(access, request, 'project-updates.verify', async (context) => {
        const operationId = readOperationId(request.body);
        if (operationId === undefined) return invalidRequest();
        const result = await verifyProjectAsync({ operationId, rootPath: context.rootPath });
        return { body: result, ...(result.verified ? {} : { status: 409 }) };
      }),
    'apm.recover': async (request: StudioApiRequest) =>
      withProjectUpdateContextAsync(access, request, 'project-updates.recover', async (context) => {
        const input = readRecoveryInput(request.body, context.rootPath);
        if (input === undefined) return invalidRequest();
        const result = await applyProjectAsync(input);
        return { body: result, ...(result.status === 'completed' ? {} : { status: 409 }) };
      }),
  };
}

/*** Resolve an authorized existing project and its existing trusted materialization before APM runs. */
async function withProjectUpdateContextAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  action: StudioProjectAction,
  next: (context: ProjectUpdateContext) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  const { projectId } = request.params;
  if (!isCanonicalProjectId(projectId)) return notFound();
  const session = await access.beginAsync(request);
  if (!session.ok) return session.denial;
  const exists = await readExistingProjectAsync(session.value, projectId);
  if (!exists) return notFound();
  const authorized = await session.value.authorizeAsync({
    action,
    scope: { kind: 'project', projectId },
  });
  if (!authorized.ok) return authorized.denial;
  const resolved = await session.value.resolveMaterializedProjectRootAsync(projectId);
  if (!resolved.ok) return resolved.denial;
  try {
    return await next({ rootPath: resolved.value });
  } catch {
    return { status: 500, body: { error: 'project_update_failed' } };
  }
}

/*** Read the selected project through its existing trusted Projects grant before resolving its root. */
async function readExistingProjectAsync(
  session: StudioProjectSession,
  projectId: string,
): Promise<boolean> {
  const authorized = await session.authorizeAsync({
    action: 'projects.read',
    scope: { kind: 'project', projectId },
  });
  if (!authorized.ok) return false;
  const repository = await authorized.value.openRepositoryAsync();
  if (!repository.ok) return false;
  return (await projects.read(repository.value, projectId)) !== null;
}

/*** Read the optional availability mode without accepting other query values. */
function readAvailability(
  value: unknown,
): Readonly<{ availability?: ApmStatusAvailabilityMode }> | null {
  return value === undefined
    ? {}
    : value === 'offline' || value === 'refresh'
      ? { availability: value }
      : null;
}

/*** Read a bounded read-only APM plan request without permitting a caller-supplied root. */
function readPlanInput(
  value: unknown,
): Readonly<{ availability?: ApmStatusAvailabilityMode; policy?: ApmPlanPolicyInput }> | undefined {
  if (value === undefined) return {};
  if (!isRecord(value) || !hasOnlyKeys(value, ['availability', 'policy'])) return undefined;
  const availability = readAvailability(value.availability);
  if (availability === null || (value.policy !== undefined && !isPlanPolicy(value.policy)))
    return undefined;
  return { ...availability, ...(value.policy === undefined ? {} : { policy: value.policy }) };
}

/*** Validate the public plan policy shape passed through unchanged to its APM owner. */
function isPlanPolicy(value: unknown): value is ApmPlanPolicyInput {
  return (
    isRecord(value) &&
    hasOnlyKeys(value, [
      'dependencyUpdates',
      'maxGeneratorIterations',
      'repairInstallations',
      'repairProjections',
      'selections',
    ]) &&
    (value.dependencyUpdates === undefined ||
      value.dependencyUpdates === 'none' ||
      value.dependencyUpdates === 'safe' ||
      value.dependencyUpdates === 'selected') &&
    (value.maxGeneratorIterations === undefined ||
      (typeof value.maxGeneratorIterations === 'number' &&
        Number.isInteger(value.maxGeneratorIterations) &&
        value.maxGeneratorIterations > 0)) &&
    (value.repairInstallations === undefined || typeof value.repairInstallations === 'boolean') &&
    (value.repairProjections === undefined || typeof value.repairProjections === 'boolean') &&
    (value.selections === undefined || Array.isArray(value.selections))
  );
}

/*** Read a reviewed start input, requiring the plan to target the server-resolved project root. */
function readApplyInput(
  value: unknown,
  rootPath: string,
): Readonly<{ mode: 'start'; permissions: ApmApplyPermissions; plan: ApmPlanResult }> | undefined {
  if (!isRecord(value) || !hasOnlyKeys(value, ['permissions', 'plan'])) return undefined;
  if (!isApplyPermissions(value.permissions) || !isPlanResult(value.plan)) return undefined;
  return value.plan.rootPath === rootPath
    ? { mode: 'start', permissions: value.permissions, plan: value.plan }
    : undefined;
}

/*** Read a durable recovery input without exposing a filesystem root to the caller. */
function readRecoveryInput(
  value: unknown,
  rootPath: string,
):
  | Readonly<{
      mode: 'resume';
      operationId: string;
      permissions: ApmApplyPermissions;
      rootPath: string;
    }>
  | undefined {
  if (!isRecord(value) || !hasOnlyKeys(value, ['operationId', 'permissions'])) return undefined;
  return isApplyPermissions(value.permissions) && isNonBlankString(value.operationId)
    ? { mode: 'resume', operationId: value.operationId, permissions: value.permissions, rootPath }
    : undefined;
}

/*** Read the durable APM operation identity required by verification. */
function readOperationId(value: unknown): string | undefined {
  return isRecord(value) &&
    hasOnlyKeys(value, ['operationId']) &&
    isNonBlankString(value.operationId)
    ? value.operationId
    : undefined;
}

/*** Check the explicit owner-controlled permission envelope required for apply and recovery. */
function isApplyPermissions(value: unknown): value is ApmApplyPermissions {
  return (
    isRecord(value) &&
    hasOnlyKeys(value, ['externalEffects', 'lifecycleScripts', 'ownerCode']) &&
    typeof value.externalEffects === 'boolean' &&
    typeof value.lifecycleScripts === 'boolean' &&
    typeof value.ownerCode === 'boolean'
  );
}

/*** Check the stable reviewed-plan envelope while leaving APM to validate plan completeness and freshness. */
function isPlanResult(value: unknown): value is ApmPlanResult {
  return (
    isRecord(value) &&
    value.schemaVersion === 2 &&
    value.operation === 'plan' &&
    isNonBlankString(value.id) &&
    isNonBlankString(value.rootPath) &&
    typeof value.complete === 'boolean' &&
    Array.isArray(value.blockers) &&
    Array.isArray(value.steps)
  );
}

/*** Check one non-blank untrusted identifier. */
function isNonBlankString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/*** Check that an untrusted record includes only the exact operation fields. */
function hasOnlyKeys(value: Readonly<Record<string, unknown>>, keys: readonly string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key));
}

/*** Check one JSON-style request record without trusting prototypes or arrays. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/*** Return the stable request rejection without reflecting caller data. */
function invalidRequest(): StudioResponse {
  return { status: 400, body: { error: 'invalid_project_update_request' } };
}

/*** Return the stable response for a missing or unaddressable project. */
function notFound(): StudioResponse {
  return { status: 404, body: { error: 'project_not_found' } };
}
