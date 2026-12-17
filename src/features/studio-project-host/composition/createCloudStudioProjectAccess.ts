import type { AuthorizationDecision } from '@ankhorage/contracts/authorization';
import type { Project, ProjectRepository } from '@ankhorage/projects';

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

const repositoryMethods = [
  'createAsync',
  'deleteAsync',
  'listAsync',
  'readAsync',
  'updateAsync',
] as const;
const storageUnavailableMessage = 'Project storage is unavailable.';

/*** Detect a non-array object returned across the injected capability boundary. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/*** Check that an injected value is a non-blank string. */
function isNonBlankString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/*** Check that an injected value carries a string principal id. */
function isPrincipal(value: unknown): value is VerifiedStudioContext['principal'] {
  return isRecord(value) && typeof value.id === 'string';
}

/*** Check that an injected value is a provider decision object. */
function isDecision(value: unknown): value is AuthorizationDecision {
  return isRecord(value);
}

/*** Validate and snapshot a resolved context; undefined means the shape cannot be trusted. */
function readVerifiedContext(value: unknown): VerifiedStudioContext | undefined {
  if (!isRecord(value) || !isPrincipal(value.principal)) return undefined;
  if (typeof value.tenantId !== 'string') return undefined;
  if (value.attributes !== undefined && !isRecord(value.attributes)) return undefined;
  return Object.freeze({
    principal: Object.freeze({ ...value.principal }),
    tenantId: value.tenantId,
    ...(value.attributes === undefined
      ? {}
      : {
          attributes: Object.freeze({ ...value.attributes }) as VerifiedStudioContext['attributes'],
        }),
  });
}

/*** Validate an issued credential result and return its token, or undefined when malformed. */
function readAccessToken(result: unknown): string | undefined {
  if (!isRecord(result) || result.ok !== true || !isRecord(result.data)) return undefined;
  return isNonBlankString(result.data.accessToken) ? result.data.accessToken : undefined;
}

/*** Check that an injected repository implements the complete owner port. */
function isProjectRepository(value: unknown): value is ProjectRepository {
  return (
    isRecord(value) &&
    repositoryMethods.every((method) => typeof Reflect.get(value, method) === 'function')
  );
}

/*** Hide provider exception detail from cloud callers while letting owner callbacks fail as-is. */
function sanitizeRepository(repository: ProjectRepository): ProjectRepository {
  const ownerErrors = new WeakSet<object>();
  const sanitizeAsync = async <T>(run: () => Promise<T>): Promise<T> => {
    try {
      return await run();
    } catch (error) {
      if (typeof error === 'object' && error !== null && ownerErrors.has(error)) throw error;
      throw new Error(storageUnavailableMessage, { cause: error });
    }
  };
  return {
    createAsync: async (project) => sanitizeAsync(async () => repository.createAsync(project)),
    deleteAsync: async (id) => sanitizeAsync(async () => repository.deleteAsync(id)),
    listAsync: async () => sanitizeAsync(async () => repository.listAsync()),
    readAsync: async (id) => sanitizeAsync(async () => repository.readAsync(id)),
    updateAsync: async (id, update) =>
      sanitizeAsync(async () =>
        repository.updateAsync(id, (project: Project) => {
          try {
            return update(project);
          } catch (error) {
            if (typeof error === 'object' && error !== null) ownerErrors.add(error);
            throw error;
          }
        }),
      ),
  };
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
    const decision: unknown = await capabilities.authorization.decideAsync(request);
    if (!isDecision(decision)) throw new Error('Malformed authorization decision.');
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
      const accessToken = issued.ok ? readAccessToken(issued.value) : undefined;
      if (accessToken === undefined) return refuse(unavailable);
      const repository = await guardAsync(async () =>
        Promise.resolve(capabilities.createRepository({ accessToken, tenantId })),
      );
      return repository.ok && isProjectRepository(repository.value)
        ? { ok: true, value: sanitizeRepository(repository.value) }
        : refuse(unavailable);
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
      return workspace.ok && isNonBlankString(workspace.value)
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
      if (resolved.value === undefined) return refuse(unauthenticated);
      const verified = readVerifiedContext(resolved.value);
      if (verified === undefined) return refuse(unavailable);
      if (verified.principal.id.trim().length === 0 || !isQualifyingTenantId(verified.tenantId))
        return refuse(unauthenticated);
      return { ok: true, value: createSession(capabilities, verified) };
    },
  };
}
