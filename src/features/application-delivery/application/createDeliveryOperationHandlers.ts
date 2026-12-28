import {
  createProjectAndroidDeploymentPlan,
  createProjectIosDeploymentPlan,
  createProjectReleasePlan,
  createProjectWebDeploymentPlan,
  inspectProjectAndroidDeployment,
  inspectProjectIosDeployment,
  inspectProjectRelease,
  inspectProjectWebDeployment,
  readProjectDeploymentConfig,
} from '@ankhorage/deploy/project';
import { resolveInfraEnvironment } from '@ankhorage/infra';
import {
  createProjectInfraLifecycle,
  type ProjectInfraOperationRequest,
} from '@ankhorage/infra/project';
import { projects } from '@ankhorage/projects';

import type { StudioResponse } from '@/types/studioOperation';
import { thenAsync } from '@/utils/thenAsync';
import { withRepositoryAsync } from '@/utils/withRepositoryAsync';
import { withSessionAsync } from '@/utils/withSessionAsync';

import { isCanonicalProjectId } from '../../studio-project-host/domain/projectResources';
import type {
  StudioApiRequest,
  StudioProjectAccess,
} from '../../studio-project-host/ports/StudioProjectAccess';

const infra = createProjectInfraLifecycle();

/*** Bind delivery inspection and planning to exact Projects revisions and published owners. */
export function createDeliveryOperationHandlers(access: StudioProjectAccess) {
  return {
    'delivery.configuration': (request: StudioApiRequest) =>
      withRevisionAsync(access, request, ({ manifest }) => ({
        body: {
          environments: {
            local: resolveInfraEnvironment({
              manifest: manifest.infra,
              environment: 'local',
              operation: 'validate',
            }),
            production: resolveInfraEnvironment({
              manifest: manifest.infra,
              environment: 'production',
              operation: 'validate',
            }),
          },
          deployment: manifest.deploy ?? null,
        },
      })),
    'infra.validate': (request: StudioApiRequest) => withInfraAsync(access, request, 'validate'),
    'infra.plan': (request: StudioApiRequest) => withInfraAsync(access, request, 'plan'),
    'infra.status': (request: StudioApiRequest) => withInfraAsync(access, request, 'status'),
    'infra.outputs': (request: StudioApiRequest) => withInfraAsync(access, request, 'outputs'),
    'infra.generate': (request: StudioApiRequest) =>
      withLocalInfraMutationAsync(access, request, 'generate'),
    'infra.up': (request: StudioApiRequest) => withLocalInfraMutationAsync(access, request, 'up'),
    'infra.down': (request: StudioApiRequest) =>
      withLocalInfraMutationAsync(access, request, 'down'),
    'deploy.inspect': (request: StudioApiRequest) =>
      withMaterializedRevisionAsync(access, request, async ({ root }) => ({
        body: { configuration: await readProjectDeploymentConfig({ projectRoot: root }) },
      })),
    'deploy.target.plan': (request: StudioApiRequest) => withTargetPlanAsync(access, request),
    'deploy.release.plan': (request: StudioApiRequest) =>
      withMaterializedRevisionAsync(access, request, async ({ root }) => {
        const inspection = await inspectProjectRelease({ projectRoot: root });
        return inspection.ok
          ? {
              body: {
                inspection: inspection.inspection,
                plan: createProjectReleasePlan(inspection.inspection),
              },
            }
          : { status: 503, body: { error: 'release_unavailable', failure: inspection.failure } };
      }),
  };
}

/*** Inspect and plan a declared Web, Android or iOS target without starting a build or submission. */
async function withTargetPlanAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
): Promise<StudioResponse> {
  const { target } = request.params;
  const body = typeof request.body === 'object' && request.body !== null ? request.body : {};
  if (target !== 'web' && target !== 'android' && target !== 'ios')
    return { status: 400, body: { error: 'deployment_target_invalid' } };
  if (target === 'android' && !isAndroidIntent(body))
    return { status: 400, body: { error: 'android_intent_invalid' } };
  if (target === 'ios' && !isIosIntent(body))
    return { status: 400, body: { error: 'ios_intent_invalid' } };
  return withMaterializedRevisionAsync(access, request, async ({ root }) => {
    if (target === 'web') {
      const result = await inspectProjectWebDeployment({ projectRoot: root });
      return result.ok
        ? {
            body: {
              inspection: result.inspection,
              plan: createProjectWebDeploymentPlan(result.inspection),
            },
          }
        : { status: 503, body: { error: 'deployment_unavailable', failure: result.failure } };
    }
    if (target === 'android' && isAndroidIntent(body)) {
      const result = await inspectProjectAndroidDeployment({ projectRoot: root, intent: body });
      return result.ok
        ? {
            body: {
              inspection: result.inspection,
              plan: createProjectAndroidDeploymentPlan(result.inspection),
            },
          }
        : { status: 503, body: { error: 'deployment_unavailable', failure: result.failure } };
    }
    if (target === 'ios' && isIosIntent(body)) {
      const result = await inspectProjectIosDeployment({ projectRoot: root, intent: body });
      return result.ok
        ? {
            body: {
              inspection: result.inspection,
              plan: createProjectIosDeploymentPlan(result.inspection),
            },
          }
        : { status: 503, body: { error: 'deployment_unavailable', failure: result.failure } };
    }
    return { status: 400, body: { error: 'deployment_intent_invalid' } };
  });
}

/*** Validate the published Android intent before provider inspection. */
function isAndroidIntent(value: object): value is Readonly<{
  buildProfile: string;
  releaseStatus: 'completed' | 'draft';
  track: 'alpha' | 'beta' | 'internal' | 'production';
}> {
  return (
    'buildProfile' in value &&
    typeof value.buildProfile === 'string' &&
    value.buildProfile.length > 0 &&
    'releaseStatus' in value &&
    (value.releaseStatus === 'draft' || value.releaseStatus === 'completed') &&
    'track' in value &&
    (value.track === 'internal' ||
      value.track === 'alpha' ||
      value.track === 'beta' ||
      value.track === 'production')
  );
}

/*** Validate the published iOS intent before provider inspection. */
function isIosIntent(value: object): value is Readonly<{ buildProfile: string; version: string }> {
  return (
    'buildProfile' in value &&
    typeof value.buildProfile === 'string' &&
    value.buildProfile.length > 0 &&
    'version' in value &&
    typeof value.version === 'string' &&
    value.version.length > 0
  );
}

/*** Execute an explicitly approved local lifecycle action; production needs a separate approval authority. */
async function withLocalInfraMutationAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  operation: 'down' | 'generate' | 'up',
): Promise<StudioResponse> {
  if (request.params.environment !== 'local')
    return { status: 503, body: { error: 'production_approval_unavailable' } };
  if (
    typeof request.body !== 'object' ||
    request.body === null ||
    !('approved' in request.body) ||
    request.body.approved !== true
  )
    return { status: 403, body: { error: 'explicit_approval_required' } };
  return withMaterializedRevisionAsync(access, request, async ({ manifest, root }) => {
    const resolved = resolveInfraEnvironment({
      manifest: manifest.infra,
      environment: 'local',
      operation,
    });
    if (!resolved.ok) return { status: 503, body: resolved };
    const input = {
      projectId: request.params.projectId,
      projectPath: root,
      manifest: manifest.infra,
      environment: 'local',
    } satisfies ProjectInfraOperationRequest;
    return { body: await infra[`${operation}Async`](input) };
  });
}

type Revision = Readonly<{
  id: string;
  manifest: NonNullable<Awaited<ReturnType<typeof projects.revision>>>['manifest'];
  root?: string;
}>;

/*** Read a persisted immutable revision inside the authorized project session. */
async function withRevisionAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  run: (revision: Revision) => Promise<StudioResponse> | StudioResponse,
): Promise<StudioResponse> {
  const { projectId, revisionId } = request.params;
  if (
    typeof projectId !== 'string' ||
    !isCanonicalProjectId(projectId) ||
    typeof revisionId !== 'string' ||
    revisionId.length === 0
  )
    return { status: 404, body: { error: 'project_revision_not_found' } };
  return withSessionAsync(access, request, async (session) =>
    withRepositoryAsync(
      session,
      'delivery.inspect',
      { kind: 'project', projectId },
      async (repository) => {
        const revision = await projects.revision(repository, { id: projectId, revisionId });
        return revision === null
          ? { status: 404, body: { error: 'project_revision_not_found' } }
          : run(revision);
      },
    ),
  );
}

/*** Materialize the exact saved revision through Projects before any owner project operation. */
async function withMaterializedRevisionAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  run: (revision: Revision & Readonly<{ root: string }>) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  const { projectId, revisionId } = request.params;
  if (
    typeof projectId !== 'string' ||
    !isCanonicalProjectId(projectId) ||
    typeof revisionId !== 'string' ||
    revisionId.length === 0
  )
    return { status: 404, body: { error: 'project_revision_not_found' } };
  return withSessionAsync(access, request, async (session) =>
    withRepositoryAsync(
      session,
      'delivery.plan',
      { kind: 'project', projectId },
      async (repository) => {
        const project = await projects.read(repository, projectId);
        if (project === null) return { status: 404, body: { error: 'project_not_found' } };
        if (project.template === undefined)
          return { status: 503, body: { error: 'project_materialization_unavailable' } };
        const revision = await projects.revision(repository, { id: projectId, revisionId });
        if (revision === null)
          return { status: 404, body: { error: 'project_revision_not_found' } };
        return thenAsync(await session.authorizeMaterializationAsync(projectId), async () =>
          thenAsync(await session.allocateWorkspaceAsync(projectId), async (workspace) => {
            const materialized = await projects.materialize(
              repository,
              session.createMaterializer(workspace),
              { id: projectId, revisionId },
            );
            if (materialized === null)
              return { status: 404, body: { error: 'project_revision_not_found' } };
            return thenAsync(
              await session.resolveMaterializedRevisionRootAsync(projectId, revisionId),
              async (root) => run({ ...revision, root }),
            );
          }),
        );
      },
    ),
  );
}

/*** Execute a read-only Infra operation for one explicitly selected manifest environment. */
async function withInfraAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  operation: 'outputs' | 'plan' | 'status' | 'validate',
): Promise<StudioResponse> {
  const { environment } = request.params;
  if (environment !== 'local' && environment !== 'production')
    return { status: 400, body: { error: 'environment_invalid' } };
  const selectedEnvironment = environment === 'local' ? 'local' : 'production';
  return withMaterializedRevisionAsync(access, request, async ({ manifest, root }) => {
    const resolved = resolveInfraEnvironment({
      manifest: manifest.infra,
      environment: selectedEnvironment,
      operation,
    });
    if (!resolved.ok) return { status: 503, body: resolved };
    const input = {
      projectId: request.params.projectId,
      projectPath: root,
      manifest: manifest.infra,
      environment: selectedEnvironment,
    } satisfies ProjectInfraOperationRequest;
    const result = await infra[`${operation}Async`](input);
    return { body: result };
  });
}
