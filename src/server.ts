import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { createProjectRepositoryFileSystemAsync, projects } from '@ankhorage/projects';
const templates = [
  { category: 'books_reading', name: 'Reeda', slug: 'reader' },
  { category: 'business_productivity', name: 'Urban Water Monitor', slug: 'urban-water-monitor' },
  { category: 'education_learning', name: 'SharkPrey', slug: 'sharkprey' },
  { category: 'food_drink', name: 'NutriFlow', slug: 'nutriflow' },
  { category: 'games', name: 'GrossMeister', slug: 'grossmeister' },
  { category: 'lifestyle', name: 'Stillpath', slug: 'stillpath' },
  { category: 'social_community', name: 'Close', slug: 'chat' },
] as const;
/*** Start the local-only Projects API for the generated Studio root application. */
async function startStudioApiAsync(): Promise<void> {
  const dataDirectory = join(process.cwd(), '.studio-data');
  await mkdir(dataDirectory, { recursive: true, mode: 0o700 });
  const repository = await createProjectRepositoryFileSystemAsync({ directory: dataDirectory });
  Bun.serve({
    hostname: '127.0.0.1',
    port: 3333,
    async fetch(request: Request) {
      const url = new URL(request.url);
      if (request.method === 'GET' && url.pathname === '/templates')
        return Response.json(templates);
      if (request.method === 'GET' && url.pathname === '/projects') {
        const values = await projects.list(repository);
        return Response.json(values.map(({ id, name, updatedAt }) => ({ id, name, updatedAt })));
      }
      if (request.method === 'POST' && url.pathname === '/projects') {
        const body = (await request.json()) as { name?: unknown };
        if (typeof body.name !== 'string' || body.name.trim() === '')
          return Response.json({ message: 'A project name is required.' }, { status: 400 });
        const project = await projects.create(repository, { name: body.name.trim() });
        return Response.json(
          { id: project.id, name: project.name, updatedAt: project.updatedAt },
          { status: 201 },
        );
      }
      return Response.json({ message: 'Not found.' }, { status: 404 });
    },
  });
  console.info('Studio API listening on http://127.0.0.1:3333');
}
void startStudioApiAsync();
