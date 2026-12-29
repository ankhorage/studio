import type { ProjectMaterializer, ProjectRepository } from '@ankhorage/projects';

/*** Describe the transport-neutral request fields the trusted host reads. */
export type StudioApiRequest = Readonly<{
  headers: Readonly<Record<string, string>>;
  params: Readonly<Record<string, string>>;
  body?: unknown;
  query?: Readonly<Record<string, readonly string[] | string | undefined>>;
}>;

/*** Name every project action a Studio operation may be authorized for. */
export type StudioProjectAction =
  | 'delivery.inspect'
  | 'delivery.plan'
  | 'project-updates.apply'
  | 'project-updates.inspect'
  | 'project-updates.recover'
  | 'project-updates.review'
  | 'project-updates.verify'
  | 'projects.create'
  | 'projects.delete'
  | 'projects.list'
  | 'projects.materialize'
  | 'projects.read'
  | 'projects.reload'
  | 'projects.restore'
  | 'projects.revision'
  | 'projects.save';

/*** Select the tenant itself or one project inside the verified tenant. */
export type StudioProjectScope =
  Readonly<{ kind: 'project'; projectId: string }> | Readonly<{ kind: 'tenant' }>;

/*** Describe one exact operation: an action evaluated against one scope. */
export type StudioProjectOperation = Readonly<{
  action: StudioProjectAction;
  scope: StudioProjectScope;
}>;

/*** Describe a closed refusal that carries no provider detail. */
export type StudioAccessDenial = Readonly<{
  body: Readonly<{ error: string }>;
  status: 401 | 403 | 503;
}>;

/*** Return either an allowed value or the closed refusal. */
export type StudioAccessResult<T> =
  Readonly<{ denial: StudioAccessDenial; ok: false }> | Readonly<{ ok: true; value: T }>;

/*** Describe an explicit allow for exactly one persistence operation. */
export interface StudioProjectGrant {
  /** Open a repository scoped to exactly this grant's operation. */
  openRepositoryAsync(): Promise<StudioAccessResult<ProjectRepository>>;
}

/*** Describe the access one verified request has to Studio project operations. */
export interface StudioProjectSession {
  /** Allocate an isolated trusted workspace for one project materialization. */
  allocateWorkspaceAsync(projectId: string): Promise<StudioAccessResult<string>>;
  /** Evaluate one persistence operation without touching persistence. */
  authorizeAsync(
    operation: StudioProjectOperation,
  ): Promise<StudioAccessResult<StudioProjectGrant>>;
  /** Evaluate whether one project revision may be materialized into a workspace. */
  authorizeMaterializationAsync(projectId: string): Promise<StudioAccessResult<true>>;
  /** Compose the canonical owner materializer for an already-authorized isolated workspace. */
  createMaterializer(targetDirectory: string): ProjectMaterializer;
  /** Resolve an existing trusted materialization without allocating or regenerating a workspace. */
  resolveMaterializedProjectRootAsync(projectId: string): Promise<StudioAccessResult<string>>;
  /** Resolve only the requested completed revision, without consulting the mutable current pointer. */
  resolveMaterializedRevisionRootAsync(
    projectId: string,
    revisionId: string,
  ): Promise<StudioAccessResult<string>>;
}

/*** Describe the composition that opens a session for one request, or refuses it. */
export interface StudioProjectAccess {
  beginAsync(request: StudioApiRequest): Promise<StudioAccessResult<StudioProjectSession>>;
}
