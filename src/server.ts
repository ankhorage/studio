import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { createFastifyApiServer, registerFastifyCorsAsync } from '@ankhorage/api-fastify';
import {
  createExpoProjectMaterializer,
  createProjectRepositoryFileSystemAsync,
  projects,
} from '@ankhorage/projects';
import { createTemplateArtifact, listTemplates, resolveTemplate } from '@ankhorage/templates';

type ProjectTemplate = Readonly<{ category: string; slug: string }>;
type CreateProjectRequest = Readonly<{ name?: unknown; template?: unknown }>;

/** Start the local Projects host used by the generated Studio application. */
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

  server.get('/templates', () =>
    listTemplates().map(({ category, name, selector, slug }) => ({
      category,
      name,
      selector,
      slug,
    })),
  );
  server.get('/projects', async () => summarizeProjects(await projects.list(repository)));
  server.get('/projects/:projectId', async (request, reply) => {
    const project = await projects.read(repository, readProjectId(request.params));
    if (project === null) return reply.code(404).send({ error: 'project_not_found' });
    return project;
  });
  server.get('/projects/:projectId/reload', async (request, reply) => {
    const manifest = await projects.reload(repository, { id: readProjectId(request.params) });
    if (manifest === null) return reply.code(404).send({ error: 'project_not_found' });
    return manifest;
  });
  server.post('/projects', async (request, reply) => {
    const input = request.body as CreateProjectRequest;
    const name = readName(input.name);
    const template = readTemplate(input.template);
    if (name === undefined || template === undefined)
      return reply.code(400).send({ error: 'A project name and published template are required.' });

    const selectedTemplate = resolveTemplate(template.category as never, template.slug);
    const project = await projects.create(repository, { name });
    const artifact = createTemplateArtifact({
      category: selectedTemplate.category,
      name,
      projectSlug: project.id,
      slug: selectedTemplate.slug,
    });
    const manifest = {
      ...artifact.manifest,
      navigator: omitGroupedRootRedirect(artifact.manifest.navigator),
    };
    const saved = await projects.save(repository, {
      expectedRevisionId: null,
      id: project.id,
      manifest: manifest as typeof artifact.manifest,
    });
    if (saved?.manifest.draft === null || saved === null)
      throw new Error('Newly created project could not be saved.');

    const targetDirectory = join(materializedDirectory, project.id);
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
    await projects.materialize(repository, materializer, {
      id: project.id,
      revisionId: saved.manifest.draft.revisionId,
    });
    return reply.code(201).send(summarizeProject(saved));
  });
  server.put('/projects/:projectId', async (request, reply) => {
    const project = await projects.read(repository, readProjectId(request.params));
    if (project === null) return reply.code(404).send({ error: 'project_not_found' });
    const body = request.body as { expectedRevisionId?: unknown; manifest?: unknown };
    if (typeof body.expectedRevisionId !== 'string' || body.manifest === undefined)
      return reply.code(400).send({ error: 'A saved revision and manifest are required.' });
    const saved = await projects.save(repository, {
      expectedRevisionId: body.expectedRevisionId,
      id: project.id,
      manifest: body.manifest as never,
    });
    return saved ?? reply.code(404).send({ error: 'project_not_found' });
  });

  await server.listen({ host: '127.0.0.1', port: 3333 });
  console.info('Studio API listening on http://127.0.0.1:3333');
}

function readName(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function readProjectId(value: unknown): string {
  return (value as { projectId: string }).projectId;
}

function omitGroupedRootRedirect<
  T extends { initialRouteName?: string; routes: readonly unknown[] },
>(navigator: T): Omit<T, 'initialRouteName'> {
  const { initialRouteName: _initialRouteName, ...withoutInitialRoute } = navigator;
  return withoutInitialRoute;
}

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

function summarizeProject(project: Awaited<ReturnType<typeof projects.create>>) {
  return {
    id: project.id,
    name: project.name,
    revisionId: project.manifest.draft?.revisionId ?? null,
    updatedAt: project.updatedAt,
  };
}

function summarizeProjects(values: readonly Awaited<ReturnType<typeof projects.create>>[]) {
  return values.map(summarizeProject);
}

void startStudioApiAsync();
