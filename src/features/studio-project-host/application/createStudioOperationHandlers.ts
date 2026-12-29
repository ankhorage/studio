import type { AppCategory } from '@ankhorage/contracts';
import { deriveProjectIdentity, type ProjectRepository, projects } from '@ankhorage/projects';
import { createTemplateArtifact, type listTemplates, resolveTemplate } from '@ankhorage/templates';

import type { StudioResponse } from '@/types/studioOperation';
import { formatTimestamp } from '@/utils/formatTimestamp';
import { withRepositoryAsync } from '@/utils/withRepositoryAsync';
import { withSessionAsync } from '@/utils/withSessionAsync';

import { readBundledTemplateAssetAsync } from '../../authoring-media/domain/readBundledTemplateAssetAsync';
import { createProjectHistoryOperationHandlers } from '../../project-history-host/application/createProjectHistoryOperationHandlers';
import { withSavedAtLabel } from '../../project-history-host/domain/withSavedAtLabel';
import { isCanonicalProjectId } from '../domain/projectResources';
import { readPublishedTemplate } from '../domain/readPublishedTemplate';
import { selectProjectsByName } from '../domain/selectProjectsByName';
import { selectPublishedTemplates } from '../domain/selectPublishedTemplates';
import { summarizeTemplatePages } from '../domain/summarizeTemplatePages';
import type {
  StudioApiRequest,
  StudioProjectAccess,
  StudioProjectAction,
  StudioProjectSession,
} from '../ports/StudioProjectAccess';

type CreateProjectRequest = Readonly<{ name?: unknown; template?: unknown }>;
type SaveProjectRequest = Readonly<{ expectedRevisionId?: unknown; manifest?: unknown }>;

/** Presentation names of the canonical category ids; the ids themselves stay the transported values. */
const CATEGORY_LABELS = new Map<string, string>(
  Object.entries({
    books_reading: 'Books & Reading',
    business_productivity: 'Business & Productivity',
    developer_tools: 'Developer Tools',
    education_learning: 'Education & Learning',
    entertainment_media: 'Entertainment & Media',
    finance_money: 'Finance & Money',
    food_drink: 'Food & Drink',
    games: 'Games',
    graphics_design: 'Graphics & Design',
    health_fitness: 'Health & Fitness',
    kids_family: 'Kids & Family',
    lifestyle: 'Lifestyle',
    medical: 'Medical',
    music_audio: 'Music & Audio',
    navigation_travel: 'Navigation & Travel',
    news_magazines: 'News & Magazines',
    photo_video: 'Photo & Video',
    reference: 'Reference',
    shopping_commerce: 'Shopping & Commerce',
    social_community: 'Social & Community',
    sports: 'Sports',
    utilities_tools: 'Utilities & Tools',
    weather: 'Weather',
  } satisfies Record<AppCategory, string>),
);

/*** Bind each Studio workspace operation to its published owner behavior through one access composition. */
export function createStudioOperationHandlers(access: StudioProjectAccess) {
  return {
    'templates.list': async (request: StudioApiRequest) =>
      withSessionAsync(access, request, () => Promise.resolve(listTemplateSummaries(request))),
    'templates.inspect': async (request: StudioApiRequest) =>
      withSessionAsync(access, request, () => Promise.resolve(inspectTemplate(request))),
    'projects.list': async (request: StudioApiRequest) =>
      withSessionAsync(access, request, async (session) =>
        withRepositoryAsync(session, 'projects.list', { kind: 'tenant' }, async (repository) => ({
          body: selectProjectsByName(
            summarizeProjects(await projects.list(repository)),
            request.query?.query,
          ),
        })),
      ),
    'projects.create': async (request: StudioApiRequest) =>
      withSessionAsync(access, request, async (session) => createProjectAsync(session, request)),
    'projects.delete': async (request: StudioApiRequest) =>
      withProjectAsync(access, request, 'projects.delete', async (repository, id) => {
        const deleted = await projects.delete(repository, id);
        return deleted === null ? missingProject() : { body: summarizeProject(deleted) };
      }),
    'projects.read': async (request: StudioApiRequest) =>
      withProjectAsync(access, request, 'projects.read', async (repository, id) => {
        const project = await projects.read(repository, id);
        return project === null ? missingProject() : { body: project };
      }),
    'projects.save': async (request: StudioApiRequest) => {
      const body = (request.body ?? {}) as SaveProjectRequest;
      if (typeof body.expectedRevisionId !== 'string' || body.manifest === undefined)
        return invalidRequest('A saved revision and manifest are required.');
      const { expectedRevisionId, manifest } = body;
      return withProjectAsync(access, request, 'projects.save', async (repository, id) => {
        const saved = await projects.save(repository, {
          expectedRevisionId,
          id,
          manifest: manifest as never,
        });
        return saved === null ? missingProject() : { body: saved };
      });
    },
    'projects.reload': async (request: StudioApiRequest) =>
      withProjectAsync(access, request, 'projects.reload', async (repository, id) => {
        const manifest = await projects.reload(repository, { id });
        return manifest === null
          ? missingProject()
          : {
              body: { ...manifest, revisions: manifest.revisions.map(withSavedAtLabel) },
            };
      }),
    ...createProjectHistoryOperationHandlers(access),
  };
}

/*** List the requested published templates, or refuse an unknown filter value. */
function listTemplateSummaries(request: StudioApiRequest): StudioResponse {
  const templates = selectPublishedTemplates(request.query ?? {});
  return templates === undefined
    ? invalidRequest('A published template filter is required.')
    : { body: templates.map(toTemplateSummary) };
}

/*** Project published catalog entries onto Studio's declared transport shape. */
function toTemplateSummary({
  category,
  name,
  selector,
  slug,
}: ReturnType<typeof listTemplates>[number]) {
  return {
    category,
    categoryLabel: CATEGORY_LABELS.get(category) ?? category,
    name,
    selector,
    slug,
  };
}

/*** Resolve one published template into its canonical manifest and referenced asset artifact. */
async function inspectTemplate(request: StudioApiRequest): Promise<StudioResponse> {
  const template = readPublishedTemplate({
    category: request.params.category,
    slug: request.params.slug,
  });
  if (template === undefined) return missingProject();
  const selectedTemplate = resolveTemplate(template.category, template.slug);
  const artifact = createTemplateArtifact({
    category: selectedTemplate.category,
    slug: selectedTemplate.slug,
  });
  const mediaUris = Object.fromEntries(
    (
      await Promise.all(
        artifact.assets.map(async ({ mediaId }) => {
          const media = await readBundledTemplateAssetAsync(
            selectedTemplate,
            artifact.manifest,
            mediaId,
          );
          return media === undefined
            ? undefined
            : ([
                mediaId,
                `data:${media.contentType};base64,${media.body.toString('base64')}`,
              ] as const);
        }),
      )
    ).filter((entry) => entry !== undefined),
  );
  return {
    body: {
      ...selectedTemplate,
      ...artifact,
      mediaUris,
      pages: summarizeTemplatePages(artifact.manifest),
    },
  };
}

/*** Run one persistence operation bound to the exact project of the request path. */
async function withProjectAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  action: StudioProjectAction,
  run: (repository: ProjectRepository, id: string) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  const id = request.params.projectId;
  if (typeof id !== 'string' || !isCanonicalProjectId(id)) return missingProject();
  return withSessionAsync(access, request, async (session) =>
    withRepositoryAsync(session, action, { kind: 'project', projectId: id }, async (repository) =>
      run(repository, id),
    ),
  );
}

/*** Create, save and materialize one project; every step is authorized before the first side effect. */
async function createProjectAsync(
  session: StudioProjectSession,
  request: StudioApiRequest,
): Promise<StudioResponse> {
  const body = (request.body ?? {}) as CreateProjectRequest;
  const name = readName(body.name);
  const template = readPublishedTemplate(body.template);
  if (name === undefined || template === undefined)
    return invalidRequest('A project name and published template are required.');
  const projectId = deriveProjectId(name);
  if (projectId === undefined) return invalidRequest('A valid project name is required.');
  const scope = { kind: 'project', projectId } as const;

  // Decide every required operation first; credentials are issued per step from its own grant.
  const created = await session.authorizeAsync({ action: 'projects.create', scope });
  if (!created.ok) return created.denial;
  const saved = await session.authorizeAsync({ action: 'projects.save', scope });
  if (!saved.ok) return saved.denial;
  const materialization = await session.authorizeMaterializationAsync(projectId);
  if (!materialization.ok) return materialization.denial;
  const revisionRead = await session.authorizeAsync({ action: 'projects.read', scope });
  if (!revisionRead.ok) return revisionRead.denial;

  const selectedTemplate = resolveTemplate(template.category, template.slug);
  const artifact = createTemplateArtifact({
    category: selectedTemplate.category,
    name,
    projectSlug: projectId,
    slug: selectedTemplate.slug,
  });

  const createRepository = await created.value.openRepositoryAsync();
  if (!createRepository.ok) return createRepository.denial;
  const project = await projects.create(createRepository.value, { name, template });
  if (project.id !== projectId) throw new Error('Created project identity is not canonical.');

  const saveRepository = await saved.value.openRepositoryAsync();
  if (!saveRepository.ok) return saveRepository.denial;
  const savedProject = await projects.save(saveRepository.value, {
    expectedRevisionId: null,
    id: project.id,
    manifest: {
      ...artifact.manifest,
      navigator: omitGroupedRootRedirect(artifact.manifest.navigator),
    } as typeof artifact.manifest,
  });
  if (savedProject?.manifest.draft === null || savedProject === null)
    throw new Error('Newly created project could not be saved.');

  const readRepository = await revisionRead.value.openRepositoryAsync();
  if (!readRepository.ok) return readRepository.denial;
  const workspace = await session.allocateWorkspaceAsync(project.id);
  if (!workspace.ok) return workspace.denial;
  const materializer = session.createMaterializer(workspace.value);
  await projects.materialize(readRepository.value, materializer, {
    id: project.id,
    revisionId: savedProject.manifest.draft.revisionId,
  });
  return { status: 201, body: summarizeProject(savedProject) };
}

/*** Derive the canonical project identity through the Projects owner, or report an unusable name. */
function deriveProjectId(name: string): string | undefined {
  try {
    return deriveProjectIdentity(name);
  } catch {
    return undefined;
  }
}

/*** Return the stable not-found response for a missing project identity. */
function missingProject() {
  return { status: 404, body: { error: 'project_not_found' } };
}

/*** Return the stable validation response for malformed workspace input. */
function invalidRequest(message: string) {
  return { status: 400, body: { error: message } };
}

/*** Read one non-empty project name from an untrusted request value. */
function readName(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

/*** Remove the grouped-template root redirect before standalone materialization. */
function omitGroupedRootRedirect<
  T extends { routes: readonly unknown[]; initialRouteName?: string },
>(navigator: T): Omit<T, 'initialRouteName'> {
  const { initialRouteName: _initialRouteName, ...withoutInitialRoute } = navigator;
  return withoutInitialRoute;
}

/*** Project the persisted owner record into the frontend's workspace summary. */
function summarizeProject(project: Awaited<ReturnType<typeof projects.create>>) {
  return {
    id: project.id,
    name: project.name,
    revisionId: project.manifest.draft?.revisionId ?? null,
    updatedAt: project.updatedAt,
    updatedLabel: formatTimestamp(project.updatedAt),
  };
}

/*** Project all persisted owner records into stable workspace summaries. */
function summarizeProjects(values: readonly Awaited<ReturnType<typeof projects.create>>[]) {
  return values.map(summarizeProject);
}
