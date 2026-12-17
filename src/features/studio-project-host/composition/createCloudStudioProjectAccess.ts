import type { ProjectRepository } from '@ankhorage/projects';

import { createAuthorizationResource, isQualifyingTenantId } from '../domain/projectResources';
import type {
  CloudStudioCapabilities,
  VerifiedStudioContext,
} from '../ports/CloudStudioCapabilities';
import type {
  StudioAccessDenial,
  StudioAccessResult,
  StudioApiRequest,
  StudioProjectAccess,
  StudioProjectGrant,
  StudioProjectOperation,
  StudioProjectSession,
} from '../ports/StudioProjectAccess';

const unauthenticated: StudioAccessDenial = { status: 401, body: { error: 'unauthenticated' } };
const forbidden: StudioAccessDenial = { status: 403, body: { error: 'forbidden' } };
const unavailable: StudioAccessDenial = { status: 503, body: { error: 'unavailable' } };

/*** Wrap a closed refusal. */
function refuse(denial: StudioAccessDenial): StudioAccessResult<never> {
  return { ok: false, denial };
}

/*** Run a provider capability and map any failure to a closed refusal. */
async function guardAsync<T>(
  run: () => Promise<T>,
): Promise<Readonly<{ ok: false }> | Readonly<{ ok: true; value: T }>> {
  try {
    return { ok: true, value: await run() };
  } catch {
    return { ok: false };
  }
}

/*** Evaluate one operation and allow only an explicit provider allow. */
async function decideAsync(
  capabilities: CloudStudioCapabilities,
  context: VerifiedStudioContext,
  operation: StudioProjectOperation,
): Promise<StudioAccessResult<Parameters<CloudStudioCapabilities['issueCredentialAsync']>[0]>> {
  const resource = createAuthorizationResource(context.tenantId, operation.scope);
  if (resource === undefined) return refuse(forbidden);
  const request = {
    action: operation.action,
    principal: context.principal,
    resource,
    ...(context.attributes === undefined ? {} : { context: context.attributes }),
  };
  // A malformed or failed provider answer throws inside the guard and is refused as unavailable.
  const decided = await guardAsync(async () => {
    const decision = await capabilities.authorization.decideAsync(request);
    return { decision, allowed: decision.effect === 'allow' };
  });
  if (!decided.ok) return refuse(unavailable);
  if (!decided.value.allowed) return refuse(forbidden);
  return { ok: true, value: { decision: decided.value.decision, request } };
}

/*** Create a grant that issues a credential only for its own allowed request. */
function createGrant(
  capabilities: CloudStudioCapabilities,
  tenantId: string,
  allowed: Parameters<CloudStudioCapabilities['issueCredentialAsync']>[0],
): StudioProjectGrant {
  return {
    openRepositoryAsync: async (): Promise<StudioAccessResult<ProjectRepository>> => {
      const issued = await guardAsync(async () => capabilities.issueCredentialAsync(allowed));
      if (!issued.ok || !issued.value.ok) return refuse(unavailable);
      const { accessToken } = issued.value.data;
      if (typeof accessToken !== 'string' || accessToken.length === 0) return refuse(unavailable);
      const repository = await guardAsync(async () =>
        Promise.resolve(capabilities.createRepository({ accessToken, tenantId })),
      );
      return repository.ok ? { ok: true, value: repository.value } : refuse(unavailable);
    },
  };
}

/*** Create the session of one verified tenant context. */
function createSession(
  capabilities: CloudStudioCapabilities,
  context: VerifiedStudioContext,
): StudioProjectSession {
  return {
    authorizeAsync: async (operation) => {
      const allowed = await decideAsync(capabilities, context, operation);
      return allowed.ok
        ? { ok: true, value: createGrant(capabilities, context.tenantId, allowed.value) }
        : allowed;
    },
    authorizeMaterializationAsync: async (projectId) => {
      const allowed = await decideAsync(capabilities, context, {
        action: 'projects.materialize',
        scope: { kind: 'project', projectId },
      });
      return allowed.ok ? { ok: true, value: true } : allowed;
    },
    allocateWorkspaceAsync: async (projectId) => {
      const workspace = await guardAsync(async () =>
        capabilities.allocateWorkspaceAsync({ projectId, tenantId: context.tenantId }),
      );
      return workspace.ok && workspace.value.length > 0
        ? { ok: true, value: workspace.value }
        : refuse(unavailable);
    },
  };
}

/*** Check that every injected capability is callable without trusting the declared shape. */
function findMissingCapabilities(capabilities: CloudStudioCapabilities): readonly string[] {
  const isFunction = (value: unknown): boolean => typeof value === 'function';
  const checks: readonly (readonly [string, unknown])[] = [
    ['authorization.decideAsync', Reflect.get(Object(capabilities.authorization), 'decideAsync')],
    ['issueCredentialAsync', Reflect.get(capabilities, 'issueCredentialAsync')],
    ['createRepository', Reflect.get(capabilities, 'createRepository')],
    ['resolveContextAsync', Reflect.get(capabilities, 'resolveContextAsync')],
    ['allocateWorkspaceAsync', Reflect.get(capabilities, 'allocateWorkspaceAsync')],
  ];
  return checks.filter(([, value]) => !isFunction(value)).map(([name]) => name);
}

/*** Compose online Studio access from injected provider capabilities; never falls back to local access. */
export function createCloudStudioProjectAccess(
  capabilities: CloudStudioCapabilities,
): StudioProjectAccess {
  const missing = findMissingCapabilities(capabilities);
  if (missing.length > 0)
    throw new Error(`Cloud Studio requires configured capabilities: ${missing.join(', ')}.`);

  return {
    beginAsync: async (request: StudioApiRequest) => {
      const resolved = await guardAsync(async () => capabilities.resolveContextAsync(request));
      if (!resolved.ok) return refuse(unavailable);
      const verified = resolved.value;
      if (
        verified === undefined ||
        verified.principal.id.trim().length === 0 ||
        !isQualifyingTenantId(verified.tenantId)
      )
        return refuse(unauthenticated);
      return { ok: true, value: createSession(capabilities, verified) };
    },
  };
}
