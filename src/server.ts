import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import {
  createFastifyApiServer,
  registerAuthorizedFastifyApiAsync,
  registerFastifyCorsAsync,
} from '@ankhorage/api-fastify';
import type { InternalRestApiDefinition } from '@ankhorage/contracts/data';
import {
  createExpoProjectMaterializer,
  createProjectRepositoryFileSystemAsync,
  projects,
} from '@ankhorage/projects';
import { CAPABILITIES as projectCapabilities } from '@ankhorage/projects/capabilities';
import {
  CAPABILITIES as templateCapabilities,
  createTemplateArtifact,
  listTemplates,
  resolveTemplate,
} from '@ankhorage/templates';

type ProjectTemplate = Readonly<{ category: string; slug: string }>;
type CreateProjectRequest = Readonly<{ name?: unknown; template?: unknown }>;
type SaveProjectRequest = Readonly<{ expectedRevisionId?: unknown; manifest?: unknown }>;

const studioApiDefinition = {
  id: 'studio-workspace',
  origin: 'internal',
  protocol: 'rest',
  basePath: '/',
  endpoints: {
    templates: {
      id: 'templates',
      kind: 'http',
      path: '/templates',
      operations: {
        'templates.list': {
          id: 'templates.list',
          protocol: 'http',
          intent: 'action',
          method: 'GET',
        },
      },
    },
    projects: {
      id: 'projects',
      kind: 'http',
      path: '/projects',
      operations: {
        'projects.list': {
          id: 'projects.list',
          protocol: 'http',
          intent: 'read',
          method: 'GET',
        },
        'projects.create': {
          id: 'projects.create',
          protocol: 'http',
          intent: 'create',
          method: 'POST',
        },
      },
    },
    project: {
      id: 'project',
      kind: 'http',
      path: '/projects/:projectId',
      operations: {
        'projects.read': {
          id: 'projects.read',
          protocol: 'http',
          intent: 'read',
          method: 'GET',
        },
        'projects.save': {
          id: 'projects.save',
          protocol: 'http',
          intent: 'update',
          method: 'PUT',
        },
      },
    },
    projectReload: {
      id: 'project-reload',
      kind: 'http',
      path: '/projects/:projectId/reload',
      operations: {
        'projects.reload': {
          id: 'projects.reload',
          protocol: 'http',
          intent: 'read',
          method: 'GET',
        },
      },
    },
  },
  handlers: {
    'templates.list': { operationId: 'templates.list', capability: 'templates.list' },
    'projects.list': { operationId: 'projects.list', capability: 'projects.list' },
    'projects.create': { operationId: 'projects.create', capability: 'projects.create' },
    'projects.read': { operationId: 'projects.read', capability: 'projects.read' },
    'projects.save': { operationId: 'projects.save', capability: 'projects.save' },
    'projects.reload': { operationId: 'projects.reload', capability: 'projects.reload' },
  },
} satisfies InternalRestApiDefinition;

/*** Start the local Studio API through the canonical API and Fastify composition. */
async function startStudioApiAsync(): Promise<void> {
  const dataDirectory = join(process.cwd(), '.studio-data');
  const materializedDirectory = join(dataDirectory, 'materialized');
  await mkdir(dataDirectory, { recursive: true, mode: 0o700 });
  await mkdir(materializedDirectory, { recursive: true, mode: 0o700 });

  const repository = await createProjectRepositoryFileSystemAsync({ directory: dataDirectory });
  const server = createFastifyApiServer({ logger: true });
  await registerFastifyCorsAsync(server, {
    origin: ['http://localhost:8081', 'http://127.0.0.1:8081'],
    methods: ['GET', 'POST', 'PUT', 'OPTIONS'],
  });
  await registerAuthorizedFastifyApiAsync(server, {
    definition: studioApiDefinition,
    context: { appId: 'studio', projectId: 'workspace' },
    authorizeAsync: authorizeLocalStudioWorkspace,
    resolveHandler: (request) => {
      const capability = [...projectCapabilities, ...templateCapabilities].find(
        (candidate) => candidate.id === request.declaration.capability,
      );
      const handler = Object.entries(
        createStudioOperationHandlers({ materializedDirectory, repository }),
      ).find(([operationId]) => operationId === request.binding.operationId)?.[1];
      if (capability === undefined || handler === undefined) return undefined;
      return {
        capability,
        approval: {
          operationId: request.binding.operationId,
          intent: request.binding.operation.intent,
          method: request.binding.method,
          capabilityId: capability.id,
          owner: capability.owner,
          scope: request.context,
        },
        handler: async (request) => preserveFastifyErrorResponseAsync(() => handler(request)),
      };
    },
  });

  await server.listen({ host: '127.0.0.1', port: 3333 });
  console.info('Studio API listening on http://127.0.0.1:3333');
}

/*** Authorize the loopback-only Studio workspace; production hosts require their own policy. */
function authorizeLocalStudioWorkspace(): true {
  return true;
}

/*** Preserve the workspace server's established Fastify error response for owner failures. */
async function preserveFastifyErrorResponseAsync(
  operation: () =>
    | { readonly body: unknown; readonly status?: number }
    | Promise<{ readonly body: unknown; readonly status?: number }>,
): Promise<{ readonly body: unknown; readonly status?: number }> {
  try {
    return await operation();
  } catch (error) {
    return {
      body: {
        error: 'Internal Server Error',
        message: error instanceof Error ? error.message : 'Internal Server Error',
        statusCode: 500,
      },
      status: 500,
    };
  }
}

/*** Bind each Studio workspace operation to its published owner behavior. */
function createStudioOperationHandlers(input: {
  readonly materializedDirectory: string;
  readonly repository: Awaited<ReturnType<typeof createProjectRepositoryFileSystemAsync>>;
}) {
  return {
    'templates.list': () => ({
      body: listTemplates().map(({ category, name, selector, slug }) => ({
        category,
        name,
        selector,
        slug,
      })),
    }),
    'projects.list': async () => ({
      body: summarizeProjects(await projects.list(input.repository)),
    }),
    'projects.create': async (request: { readonly body?: unknown }) => {
      const body = request.body as CreateProjectRequest;
      const name = readName(body.name);
      const template = readTemplate(body.template);
      if (name === undefined || template === undefined)
        return invalidRequest('A project name and published template are required.');

      const selectedTemplate = resolveTemplate(template.category as never, template.slug);
      const project = await projects.create(input.repository, { name });
      const artifact = createTemplateArtifact({
        category: selectedTemplate.category,
        name,
        projectSlug: project.id,
        slug: selectedTemplate.slug,
      });
      const saved = await projects.save(input.repository, {
        expectedRevisionId: null,
        id: project.id,
        manifest: {
          ...artifact.manifest,
          navigator: omitGroupedRootRedirect(artifact.manifest.navigator),
        } as typeof artifact.manifest,
      });
      if (saved?.manifest.draft === null || saved === null)
        throw new Error('Newly created project could not be saved.');

      const targetDirectory = join(input.materializedDirectory, project.id);
      await mkdir(targetDirectory, { mode: 0o700 });
      const materializer = createExpoProjectMaterializer({
        navigator: {
          bindings: { guards: {}, screens: {} },
          expoRouterVersion: '57.0.31',
          platform: 'web',
        },
        targetDirectory,
        template: { category: selectedTemplate.category, slug: selectedTemplate.slug },
      });
      await projects.materialize(input.repository, materializer, {
        id: project.id,
        revisionId: saved.manifest.draft.revisionId,
      });
      return { status: 201, body: summarizeProject(saved) };
    },
    'projects.read': async (request: { readonly params: Readonly<Record<string, string>> }) => {
      const project = await projects.read(input.repository, readProjectId(request.params));
      return project === null ? missingProject() : { body: project };
    },
    'projects.save': async (request: {
      readonly body?: unknown;
      readonly params: Readonly<Record<string, string>>;
    }) => {
      const body = request.body as SaveProjectRequest;
      if (typeof body.expectedRevisionId !== 'string' || body.manifest === undefined)
        return invalidRequest('A saved revision and manifest are required.');
      const saved = await projects.save(input.repository, {
        expectedRevisionId: body.expectedRevisionId,
        id: readProjectId(request.params),
        manifest: body.manifest as never,
      });
      return saved === null ? missingProject() : { body: saved };
    },
    'projects.reload': async (request: { readonly params: Readonly<Record<string, string>> }) => {
      const manifest = await projects.reload(input.repository, {
        id: readProjectId(request.params),
      });
      return manifest === null ? missingProject() : { body: manifest };
    },
  };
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

/*** Read the canonical project identifier from a transport path record. */
function readProjectId(value: Readonly<Record<string, string>>): string {
  return value.projectId;
}

/*** Remove the grouped-template root redirect before standalone materialization. */
function omitGroupedRootRedirect<
  T extends { initialRouteName?: string; routes: readonly unknown[] },
>(navigator: T): Omit<T, 'initialRouteName'> {
  const { initialRouteName: _initialRouteName, ...withoutInitialRoute } = navigator;
  return withoutInitialRoute;
}

/*** Validate one published template selector from an untrusted request value. */
function readTemplate(value: unknown): ProjectTemplate | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const candidate = value as { category?: unknown; slug?: unknown };
  if (typeof candidate.category !== 'string' || typeof candidate.slug !== 'string')
    return undefined;
  return listTemplates().some(
    (template) => template.category === candidate.category && template.slug === candidate.slug,
  )
    ? { category: candidate.category, slug: candidate.slug }
    : undefined;
}

/*** Project the persisted owner record into the frontend's workspace summary. */
function summarizeProject(project: Awaited<ReturnType<typeof projects.create>>) {
  return {
    id: project.id,
    name: project.name,
    revisionId: project.manifest.draft?.revisionId ?? null,
    updatedAt: project.updatedAt,
  };
}

/*** Project all persisted owner records into stable workspace summaries. */
function summarizeProjects(values: readonly Awaited<ReturnType<typeof projects.create>>[]) {
  return values.map(summarizeProject);
}

void startStudioApiAsync();
