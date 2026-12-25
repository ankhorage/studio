import { expect, test } from 'bun:test';

import {
  dispatchRuntimeComponentEvent,
  resolveRuntimeBindingsAsync,
  resolveScreenOperationLoaders,
} from '@ankhorage/runtime';
import { createLegendStateAdapter } from '@ankhorage/state-legend';

import manifest from './ankh.manifest';

test('keeps the category choices unfiltered while loading the filtered catalog and projects', () => {
  const loaders = resolveScreenOperationLoaders(manifest.screens['studio-workspace']);

  expect(loaders.map((loader) => [loader.result, Object.keys(loader.input ?? {})])).toEqual([
    ['templates', ['query', 'category']],
    ['templateCategories', ['distinct']],
    ['projects', ['query']],
  ]);
});

test('combines category selection, all categories and text search', async () => {
  const session = createSession();

  await session.dispatchAsync('template-search', 'valueChange', 'met');
  await session.dispatchAsync('template-categories', 'valueChange', 'games');
  await session.dispatchAsync('template-search', 'valueChange', 'meta');
  await session.dispatchAsync('template-category-all', 'press');

  const list = 'api.studio-workspace.templates.list';
  expect(session.requests).toEqual([
    { capability: list, input: { query: 'met' } },
    { capability: list, input: { category: 'games', query: 'met' } },
    { capability: list, input: { category: 'games', query: 'meta' } },
    { capability: list, input: { query: 'meta' } },
  ]);
});

test('searches projects with the typed name', async () => {
  const session = createSession();

  await session.dispatchAsync('project-search', 'valueChange', 'atlas');

  expect(session.requests).toEqual([
    { capability: 'api.studio-workspace.projects.list', input: { query: 'atlas' } },
  ]);
});

const eventTypes = new Map([
  ['project-search', 'searchInput.valueChange'],
  ['template-categories', 'chipGroup.valueChange'],
  ['template-category-all', 'chip.press'],
  ['template-search', 'searchInput.valueChange'],
]);

/*** Dispatch authored workspace events against real state and record every API input. */
function createSession() {
  const stateAdapter = createLegendStateAdapter();
  const requests: unknown[] = [];
  const dispatchAsync = async (id: string, eventName: string, value?: string) => {
    const diagnostics = await dispatchRuntimeComponentEvent({
      dataBindings: manifest.dataBindings,
      event: {
        payload: value === undefined ? {} : { value },
        sourceNodeId: id,
        type: eventTypes.get(id) ?? eventName,
      },
      eventName,
      executeCapability: ({ capability, input }) => {
        const values = input as { path: string; value: string };
        if (capability === 'state.set') stateAdapter.set(values.path, values.value);
        else requests.push({ capability, input });
        return Promise.resolve({ ok: true, data: [] });
      },
      node: { id, type: 'View' },
      stateAdapter,
    });
    expect(diagnostics).toEqual([]);
  };
  return { dispatchAsync, requests };
}

test('offers the returned categories and marks All categories until one is chosen', async () => {
  const stateAdapter = createLegendStateAdapter();
  const resolveAsync = async (id: string) =>
    (
      await resolveRuntimeBindingsAsync({
        dataBindings: manifest.dataBindings,
        node: { id, type: 'View' },
        resultSlots: { templateCategories: [{ category: 'games', categoryLabel: 'Games' }] },
        stateAdapter,
      } as never)
    ).props;

  expect((await resolveAsync('template-categories')).items).toEqual([
    { label: 'Games', value: 'games' },
  ]);
  expect((await resolveAsync('template-category-all')).selected).toBe(true);
  stateAdapter.set('templateCategory', 'games');
  expect((await resolveAsync('template-category-all')).selected).toBe(false);
});
