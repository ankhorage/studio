import { expect, test } from 'bun:test';

import type { ProjectRepository } from '@ankhorage/projects';
import { listTemplates, searchTemplates } from '@ankhorage/templates';

import type { StudioProjectAccess, StudioProjectAction } from '../ports/StudioProjectAccess';

import { createStudioOperationHandlers } from './createStudioOperationHandlers';

test('derives one category choice per published category from the live catalog', async () => {
  const response = await listTemplatesAsync({ distinct: 'category' });
  const categories = readField(response.body, 'category');

  expect(categories).toEqual([...new Set(listTemplates().map((template) => template.category))]);
});

test('includes verified published media in the authorized Reeda preview', async () => {
  const handlers = createStudioOperationHandlers(createAccess([]));
  const response = await handlers['templates.inspect']({
    headers: {},
    params: { category: 'books_reading', slug: 'reader' },
  });
  const mediaUris = Reflect.get(response.body as object, 'mediaUris') as Record<string, string>;

  expect(mediaUris['the-jungle-book-cover']).toStartWith('data:image/png;base64,');
  expect(mediaUris['nav-home']).toStartWith('data:image/svg+xml;base64,');
});

test('labels categories readably and keeps the canonical ids', async () => {
  const response = await listTemplatesAsync({ distinct: 'category' });
  const categories = readField(response.body, 'category');
  const labels = readField(response.body, 'categoryLabel');

  expect(categories).toEqual([...new Set(listTemplates().map((template) => template.category))]);
  expect(labels).toHaveLength(categories.length);
  expect(labels.filter((label) => typeof label !== 'string' || label.includes('_'))).toEqual([]);
});

test('filters the catalog by the exact category', async () => {
  const [{ category }] = listTemplates();
  const response = await listTemplatesAsync({ category });

  expect(readField(response.body, 'selector')).toEqual(
    listTemplates(category).map((template) => template.selector),
  );
});

test('combines the category filter with the owner text search', async () => {
  const [first] = listTemplates();
  const other = listTemplates().find((template) => template.category !== first.category);
  if (other === undefined) throw new Error('Expected two published categories.');

  const matching = await listTemplatesAsync({ category: first.category, query: first.name });
  const excluded = await listTemplatesAsync({ category: other.category, query: first.name });

  expect(readField(matching.body, 'selector')).toContain(first.selector);
  expect(readField(excluded.body, 'selector')).toEqual(
    searchTemplates(first.name)
      .filter((template) => template.category === other.category)
      .map((template) => template.selector),
  );
});

test('treats a blank category as all categories and refuses unknown filter values', async () => {
  const all = await listTemplatesAsync({ category: '', query: '' });

  expect(readField(all.body, 'selector')).toEqual(listTemplates().map(({ selector }) => selector));
  expect((await listTemplatesAsync({ category: 'Dashboard' })).status).toBe(400);
  expect((await listTemplatesAsync({ category: ['games', 'games'] })).status).toBe(400);
  expect((await listTemplatesAsync({ distinct: 'name' })).status).toBe(400);
});

test('searches the authorized project list by name, ignoring case', async () => {
  const actions: StudioProjectAction[] = [];
  const handlers = createStudioOperationHandlers(createAccess(actions));
  const listAsync = async (query?: string) =>
    handlers['projects.list']({ headers: {}, params: {}, query: { query } });

  expect(readField((await listAsync(' LEDG ')).body, 'name')).toEqual(['Ledger']);
  expect(readField((await listAsync('absent')).body, 'name')).toEqual([]);
  expect(readField((await listAsync()).body, 'name')).toEqual(['Atlas', 'Ledger']);
  expect(actions).toEqual(['projects.list', 'projects.list', 'projects.list']);
});

test('returns no project matches when listing is not authorized', async () => {
  const denial = { status: 403, body: { error: 'forbidden' } } as const;
  const handlers = createStudioOperationHandlers({
    beginAsync: () => Promise.resolve({ ok: false, denial }),
  });

  expect(
    await handlers['projects.list']({ headers: {}, params: {}, query: { query: 'Atlas' } }),
  ).toEqual(denial);
});

/*** Run the template listing handler for one query string. */
async function listTemplatesAsync(query: Readonly<Record<string, readonly string[] | string>>) {
  return createStudioOperationHandlers(createAccess([]))['templates.list']({
    headers: {},
    params: {},
    query,
  });
}

/*** Read one field of every listed entry. */
function readField(body: unknown, field: string): unknown[] {
  return (body as readonly object[]).map((entry): unknown => Reflect.get(entry, field));
}

/*** Provide an allowed session over two stored projects and record every authorized action. */
function createAccess(actions: StudioProjectAction[]): StudioProjectAccess {
  const repository = {
    listAsync: () =>
      Promise.resolve(
        ['Atlas', 'Ledger'].map((name) => ({
          id: name.toLowerCase(),
          name,
          updatedAt: '2026-01-01T00:00:00.000Z',
          manifest: { draft: null },
        })),
      ),
  } as unknown as ProjectRepository;
  return {
    beginAsync: () =>
      Promise.resolve({
        ok: true,
        value: {
          authorizeAsync: ({ action }: { action: StudioProjectAction }) => {
            actions.push(action);
            return Promise.resolve({
              ok: true,
              value: {
                openRepositoryAsync: () => Promise.resolve({ ok: true, value: repository }),
              },
            });
          },
        } as never,
      }),
  };
}
