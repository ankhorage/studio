import {
  createExpoProjectMaterializer,
  type ProjectRepository,
  projects,
} from '@ankhorage/projects';
import { resolveTemplate } from '@ankhorage/templates';

import { isCanonicalProjectId } from '../../studio-project-host/domain/projectResources';
import { readPublishedTemplate } from '../../studio-project-host/domain/readPublishedTemplate';
import type {
  StudioAccessResult,
  StudioApiRequest,
  StudioProjectAccess,
  StudioProjectAction,
  StudioProjectScope,
  StudioProjectSession,
} from '../../studio-project-host/ports/StudioProjectAccess';

type RestoreProjectRequest = Readonly<{ expectedRevisionId: null | string; revisionId: string }>;
type MaterializeProjectRequest = Readonly<{ template?: unknown }>;
type StudioResponse = Readonly<{ body: unknown; status?: number }>;

/*** Bind immutable revision history operations to Projects through the trusted Studio access composition. */
export function createProjectHistoryOperationHandlers(access: StudioProjectAccess) {
  return {
    'projects.revision': async (request: StudioApiRequest) =>
      withRevisionAsync(
        access,
        request,
        'projects.revision',
        async (repository, id, revisionId) => {
          const revision = await projects.revision(repository, { id, revisionId });
          return revision === null ? missingProject() : { body: revision };
        },
      ),
    'projects.restore': async (request: StudioApiRequest) => {
      const body = readRestoreProjectRequest(request.body);
      if (body === undefined)
        return invalidRequest('A saved revision and revision to restore are required.');
      return withProjectAsync(access, request, 'projects.restore', async (repository, id) => {
        try {
          const project = await projects.restore(repository, { id, ...body });
          return project === null ? missingProject() : { body: project };
        } catch (error) {
          if (isRevisionConflict(error)) return revisionConflict();
          throw error;
        }
      });
    },
    'projects.materialize': async (request: StudioApiRequest) => {
      const template = readMaterializeProjectRequest(request.body);
      if (template === undefined) return invalidRequest('A published template is required.');
      return materializeRevisionAsync(access, request, template);
    },
  };
}

/*** Return the closed refusal response of a denied access result, or run the next step. */
async function thenAsync<T>(
  result: StudioAccessResult<T>,
  next: (value: T) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  return result.ok ? next(result.value) : result.denial;
}

/*** Open the access session of one request, or return its closed refusal. */
async function withSessionAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  next: (session: StudioProjectSession) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  return thenAsync(await access.beginAsync(request), next);
}

/*** Authorize one project action and scope a repository to exactly that grant. */
async function withRepositoryAsync(
  session: StudioProjectSession,
  action: StudioProjectAction,
  scope: StudioProjectScope,
  next: (repository: ProjectRepository) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  return thenAsync(await session.authorizeAsync({ action, scope }), async (grant) =>
    thenAsync(await grant.openRepositoryAsync(), next),
  );
}

/*** Resolve the canonical project scope before any authorization decision. */
function readProjectScope(
  request: StudioApiRequest,
): Readonly<{ id: string; scope: StudioProjectScope }> | undefined {
  const id = request.params.projectId;
  return typeof id === 'string' && isCanonicalProjectId(id)
    ? { id, scope: { kind: 'project', projectId: id } }
    : undefined;
}

/*** Run one operation against the project identity bound in the request path. */
async function withProjectAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  action: StudioProjectAction,
  run: (repository: ProjectRepository, id: string) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  const project = readProjectScope(request);
  if (project === undefined) return missingProject();
  return withSessionAsync(access, request, async (session) =>
    withRepositoryAsync(session, action, project.scope, async (repository) =>
      run(repository, project.id),
    ),
  );
}

/*** Run a revision operation after validating the exact immutable revision identity. */
async function withRevisionAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  action: StudioProjectAction,
  run: (repository: ProjectRepository, id: string, revisionId: string) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  const { revisionId } = request.params;
  if (typeof revisionId !== 'string' || revisionId.length === 0) return missingProject();
  return withProjectAsync(access, request, action, async (repository, id) =>
    run(repository, id, revisionId),
  );
}

/*** Materialize an existing immutable revision only after both required decisions have allowed it. */
async function materializeRevisionAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  template: NonNullable<ReturnType<typeof readPublishedTemplate>>,
): Promise<StudioResponse> {
  const project = readProjectScope(request);
  const { revisionId } = request.params;
  if (project === undefined || typeof revisionId !== 'string' || revisionId.length === 0)
    return missingProject();
  return withSessionAsync(access, request, async (session) => {
    const materialization = await session.authorizeMaterializationAsync(project.id);
    if (!materialization.ok) return materialization.denial;
    return withRepositoryAsync(session, 'projects.read', project.scope, async (repository) => {
      const revision = await projects.revision(repository, { id: project.id, revisionId });
      if (revision === null) return missingProject();
      const workspace = await session.allocateWorkspaceAsync(project.id);
      if (!workspace.ok) return workspace.denial;
      const selectedTemplate = resolveTemplate(template.category as never, template.slug);
      const materializer = createExpoProjectMaterializer({
        navigator: {
          bindings: { guards: {}, screens: {} },
          expoRouterVersion: '58.1.0',
          platform: 'web',
        },
        targetDirectory: workspace.value,
        template: { category: selectedTemplate.category, slug: selectedTemplate.slug },
      });
      const materialized = await projects.materialize(repository, materializer, {
        id: project.id,
        revisionId,
      });
      return materialized === null ? missingProject() : { body: materialized };
    });
  });
}

/*** Validate the owner-defined compare-and-swap restore input before persistence. */
function readRestoreProjectRequest(value: unknown): RestoreProjectRequest | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const candidate = value as Readonly<{ expectedRevisionId?: unknown; revisionId?: unknown }>;
  return typeof candidate.revisionId === 'string' &&
    candidate.revisionId.length > 0 &&
    (candidate.expectedRevisionId === null || typeof candidate.expectedRevisionId === 'string')
    ? { expectedRevisionId: candidate.expectedRevisionId, revisionId: candidate.revisionId }
    : undefined;
}

/*** Validate the template selector required by the canonical Projects materializer. */
function readMaterializeProjectRequest(value: unknown) {
  if (typeof value !== 'object' || value === null) return undefined;
  return readPublishedTemplate((value as MaterializeProjectRequest).template);
}

/*** Identify the published Projects compare-and-swap conflict without exposing storage failures. */
function isRevisionConflict(error: unknown): boolean {
  return error instanceof Error && error.message.startsWith('Project manifest revision conflict:');
}

/*** Return the stable not-found response for a missing project or revision identity. */
function missingProject(): StudioResponse {
  return { status: 404, body: { error: 'project_not_found' } };
}

/*** Return the stable conflict response for a stale compare-and-swap revision pointer. */
function revisionConflict(): StudioResponse {
  return { status: 409, body: { error: 'project_conflict' } };
}

/*** Return the stable validation response for malformed history input. */
function invalidRequest(message: string): StudioResponse {
  return { status: 400, body: { error: message } };
}
