import type {
  AuthorizationAttributes,
  AuthorizationDecision,
  AuthorizationDecisionRequest,
  AuthorizationPrincipal,
} from '@ankhorage/contracts/authorization';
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

import { createStudioProjectMaterializer } from './createStudioProjectMaterializer';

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

/*** Check that an injected value is a provider decision object. */
function isDecision(value: unknown): value is AuthorizationDecision {
  return isRecord(value);
}

type SerializableValue = AuthorizationAttributes[string];
const unsafe = Symbol('unsafe');
type Snapshot = SerializableValue | typeof unsafe;
const maxSnapshotDepth = 32;

/*** Detect a plain data object: no exotic prototype, accessors or symbol keys. */
function isPlainObject(value: unknown): value is Readonly<Record<string, unknown>> {
  if (!isRecord(value)) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return (
    (prototype === Object.prototype || prototype === null) &&
    Object.getOwnPropertySymbols(value).length === 0
  );
}

/*** Read one own data property without invoking accessors; undefined means it is not plain data. */
function readOwnData(source: object, key: string): Readonly<{ value: unknown }> | undefined {
  const descriptor = Object.getOwnPropertyDescriptor(source, key);
  return descriptor !== undefined && 'value' in descriptor
    ? { value: descriptor.value }
    : undefined;
}

/*** Snapshot every listed child as a key/value pair, or report the whole collection unsafe. */
function snapshotChildren(
  source: object,
  keys: readonly string[],
  path: readonly object[],
): readonly (readonly [string, SerializableValue])[] | typeof unsafe {
  const entries = keys.map((key) => {
    const own = readOwnData(source, key);
    return [key, own === undefined ? unsafe : snapshotValue(own.value, path)] as const;
  });
  const isSafe = (
    entry: readonly [string, Snapshot],
  ): entry is readonly [string, SerializableValue] => entry[1] !== unsafe;
  return entries.every(isSafe) ? entries : unsafe;
}

/*** Deep-copy serializable data into an independent frozen value; cycles, depth and host objects are unsafe. */
function snapshotValue(value: unknown, ancestors: readonly object[]): Snapshot {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : unsafe;
  if (typeof value !== 'object') return unsafe;
  if (ancestors.length >= maxSnapshotDepth || ancestors.includes(value)) return unsafe;
  const path = [...ancestors, value];
  if (Array.isArray(value)) {
    if (Object.getPrototypeOf(value) !== Array.prototype) return unsafe;
    const keys = Array.from({ length: value.length }, (_, index) => String(index));
    const items = snapshotChildren(value, keys, path);
    return items === unsafe ? unsafe : Object.freeze(items.map(([, item]) => item));
  }
  if (!isPlainObject(value)) return unsafe;
  const entries = snapshotChildren(value, Object.keys(value), path);
  return entries === unsafe ? unsafe : Object.freeze(Object.fromEntries(entries));
}

/*** Snapshot optional authorization attributes; undefined input is absent, anything else must be a serializable record. */
function readAttributes(
  value: unknown,
): Readonly<{ ok: false }> | Readonly<{ ok: true; value: AuthorizationAttributes | undefined }> {
  if (value === undefined) return { ok: true, value: undefined };
  if (!isPlainObject(value)) return { ok: false };
  const snapshot = snapshotValue(value, []);
  return snapshot === unsafe
    ? { ok: false }
    : { ok: true, value: snapshot as AuthorizationAttributes };
}

/*** Snapshot optional principal roles; undefined input is absent, anything else must be a string array. */
function readRoles(
  value: unknown,
): Readonly<{ ok: false }> | Readonly<{ ok: true; value: readonly string[] | undefined }> {
  if (value === undefined) return { ok: true, value: undefined };
  const snapshot = snapshotValue(value, []);
  return Array.isArray(snapshot) && snapshot.every((role) => typeof role === 'string')
    ? { ok: true, value: snapshot }
    : { ok: false };
}

/*** Validate and snapshot the complete principal contract; undefined means it cannot be trusted. */
function readPrincipal(value: unknown): AuthorizationPrincipal | undefined {
  if (!isPlainObject(value) || typeof value.id !== 'string') return undefined;
  const attributes = readAttributes(value.attributes);
  const roles = readRoles(value.roles);
  if (!attributes.ok || !roles.ok) return undefined;
  return Object.freeze({
    id: value.id,
    ...(attributes.value === undefined ? {} : { attributes: attributes.value }),
    ...(roles.value === undefined ? {} : { roles: roles.value }),
  });
}

/*** Validate and snapshot a resolved context; undefined means the shape cannot be trusted. */
function readVerifiedContext(value: unknown): undefined | VerifiedStudioContext {
  if (!isPlainObject(value) || typeof value.tenantId !== 'string') return undefined;
  const principal = readPrincipal(value.principal);
  const attributes = readAttributes(value.attributes);
  if (principal === undefined || !attributes.ok) return undefined;
  return Object.freeze({
    principal,
    tenantId: value.tenantId,
    ...(attributes.value === undefined ? {} : { attributes: attributes.value }),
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
  // Freeze the whole request so a provider cannot alter what credential issuance later receives.
  const request: AuthorizationDecisionRequest = Object.freeze({
    action: operation.action,
    principal: context.principal,
    resource: Object.freeze({
      ...resource,
      ...(resource.attributes === undefined
        ? {}
        : { attributes: Object.freeze({ ...resource.attributes }) }),
    }),
    ...(context.attributes === undefined ? {} : { context: context.attributes }),
  });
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
    resolveMaterializedProjectRootAsync: () => Promise.resolve(refuse(unavailable)),
    resolveMaterializedRevisionRootAsync: () => Promise.resolve(refuse(unavailable)),
    createMaterializer: createStudioProjectMaterializer,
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
