import { type ProjectRepository, projects } from '@ankhorage/projects';

import type { StudioResponse } from '@/types/studioOperation';
import { thenAsync } from '@/utils/thenAsync';
import { withRepositoryAsync } from '@/utils/withRepositoryAsync';
import { withSessionAsync } from '@/utils/withSessionAsync';

import { isCanonicalProjectId } from '../../studio-project-host/domain/projectResources';
import type {
  StudioApiRequest,
  StudioProjectAccess,
  StudioProjectAction,
  StudioProjectScope,
} from '../../studio-project-host/ports/StudioProjectAccess';
import { withSavedAtLabel } from '../domain/withSavedAtLabel';

type RestoreProjectRequest = Readonly<{ expectedRevisionId: null | string; revisionId: string }>;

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
      const { revisionId } = request.params;
      const project = readProjectScope(request);
      if (project === undefined || typeof revisionId !== 'string' || revisionId.length === 0)
        return missingProject();
      return withSessionAsync(access, request, async (session) =>
        withRepositoryAsync(session, 'projects.materialize', project.scope, async (repository) => {
          const persisted = await projects.read(repository, project.id);
          if (persisted === null) return missingProject();
          if (persisted.template === undefined) return materializationUnavailable();
          return thenAsync(await session.allocateWorkspaceAsync(project.id), async (workspace) => {
            const revision = await projects.materialize(
              repository,
              session.createMaterializer(workspace),
              { id: project.id, revisionId },
            );
            return revision === null ? missingProject() : { body: withSavedAtLabel(revision) };
          });
        }),
      );
    },
  };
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

/*** Refuse materialization where a legacy project has no verified template provenance. */
function materializationUnavailable(): StudioResponse {
  return {
    status: 501,
    body: { error: 'project_materialization_unavailable' },
  };
}

/*** Return the stable validation response for malformed history input. */
function invalidRequest(message: string): StudioResponse {
  return { status: 400, body: { error: message } };
}
