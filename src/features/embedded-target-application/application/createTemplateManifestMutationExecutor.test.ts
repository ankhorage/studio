import { expect, test } from 'bun:test';

import { type AppManifest, parseAppManifest, type ThemeConfig } from '@ankhorage/contracts';

import manifest from '@/ankh.manifest';

import { THEME_MUTATION_CAPABILITY } from '../constants/themeMutation';

import { createTemplateManifestMutationExecutor } from './createTemplateManifestMutationExecutor';

const projectId = 'studio-project';
const revisionId = 'revision-1';
const themeId = manifest.activeThemeId;
const activeTheme = {
  id: themeId,
  name: 'Themed',
  light: { harmony: 'analogous', primaryColor: '#ffffff' },
  dark: { harmony: 'analogous', primaryColor: '#000000' },
  recipes: {},
  tokens: {
    radii: { card: 8 },
    shadows: { card: 4 },
    spacing: { page: 16 },
    typography: { sizes: { body: 16 } },
  },
} satisfies ThemeConfig;
const themedManifest = {
  ...manifest,
  themes: {
    ...manifest.themes,
    [themeId]: activeTheme,
  },
} satisfies AppManifest;
// Token references resolve only from a theme ZORA can compile; the colors above are not compilable.
const tokenTheme = {
  ...activeTheme,
  light: { harmony: 'analogous', primaryColor: '#2563eb' },
  dark: { harmony: 'analogous', primaryColor: '#2563eb' },
} satisfies ThemeConfig;
const tokenManifest = {
  ...themedManifest,
  themes: { ...themedManifest.themes, [themeId]: tokenTheme },
} satisfies AppManifest;

test('delegates supported Templates manifest mutations through the active project draft', async () => {
  const updated: AppManifest[] = [];
  const execute = createExecutor(manifest, updated);

  expect(
    await execute({
      capability: 'templates.manifest.instance-property.update',
      input: request({
        nodeId: 'create-project',
        property: 'children',
        screenId: 'studio-workspace',
        value: 'Create a new project',
      }),
    }),
  ).toEqual({ data: null, ok: true });
  expect(updated.at(-1)?.screens['studio-workspace'].root).not.toBe(
    manifest.screens['studio-workspace'].root,
  );

  const afterProperty = updated.at(-1);
  if (afterProperty === undefined) throw new Error('Expected an updated manifest.');
  const existingActions = afterProperty.dataBindings?.['create-project']?.events?.press.length ?? 0;
  const append = createExecutor(afterProperty, updated);
  await append({
    capability: 'templates.manifest.binding.event.append',
    input: request({
      binding: { target: { capability: 'navigator.navigate' } },
      eventName: 'press',
      nodeId: 'create-project',
      screenId: 'studio-workspace',
    }),
  });
  expect(updated.at(-1)?.dataBindings?.['create-project']?.events?.press).toHaveLength(
    existingActions + 1,
  );

  const afterAppend = updated.at(-1);
  if (afterAppend === undefined) throw new Error('Expected an updated manifest.');
  const remove = createExecutor(afterAppend, updated);
  await remove({
    capability: 'templates.manifest.binding.event.remove',
    input: request({
      eventName: 'press',
      index: existingActions,
      nodeId: 'create-project',
      screenId: 'studio-workspace',
    }),
  });
  expect(updated.at(-1)?.dataBindings?.['create-project']?.events?.press).toHaveLength(
    existingActions,
  );
});

test('rejects stale authority and invalid owner mutations without writing the draft', async () => {
  const updated: AppManifest[] = [];
  const execute = createExecutor(manifest, updated);

  expect(
    await execute({
      capability: 'templates.manifest.screen.remove',
      input: { projectId, revisionId: 'stale', screenId: 'studio-workspace' },
    }),
  ).toMatchObject({ ok: false });
  expect(
    await execute({
      capability: 'templates.manifest.screen.remove',
      input: request({ screenId: 'studio-workspace' }),
    }),
  ).toMatchObject({ ok: false });
  expect(updated).toEqual([]);
});

test('applies Theme root and section projections to the active theme immutably', async () => {
  const updated: AppManifest[] = [];
  const cases = [
    { pathPrefix: [], path: ['name'], value: 'Renamed' },
    { pathPrefix: ['light'], path: ['primaryColor'], value: '#123456' },
    { pathPrefix: ['dark'], path: ['primaryColor'], value: '#654321' },
    { pathPrefix: ['tokens', 'typography'], path: ['sizes', 'body'], value: 18 },
    { pathPrefix: ['tokens', 'spacing'], path: ['page'], value: 20 },
    { pathPrefix: ['tokens', 'radii'], path: ['card'], value: 12 },
    { pathPrefix: ['tokens', 'shadows'], path: ['card'], value: 6 },
  ];

  for (const { pathPrefix, path, value } of cases) {
    const execute = createExecutor(themedManifest, updated);
    expect(await execute(themeRequest({ path, pathPrefix, value }))).toEqual({
      data: null,
      ok: true,
    });
    expect(['themes', themeId, ...pathPrefix, ...path].reduce(readEntry, updated.at(-1))).toEqual(
      value,
    );
    expect(['themes', themeId, 'recipes'].reduce<unknown>(readEntry, updated.at(-1))).toEqual({});
    expect(updated.at(-1)).not.toBe(themedManifest);
  }
  expect(
    ['themes', themeId, 'tokens', 'spacing', 'page'].reduce<unknown>(readEntry, themedManifest),
  ).toBe(16);
});

test('rejects Theme requests outside the loaded draft or the supported mutation boundary', async () => {
  const updated: AppManifest[] = [];
  const execute = createExecutor(themedManifest, updated);
  const valid = { path: ['name'], pathPrefix: [], value: 'Renamed' };

  const overrides: readonly Readonly<Record<string, null | number | object | string>>[] = [
    { revisionId: 'stale' },
    { projectId: 'other-project' },
    { themeId: 'other-theme' },
    { path: ['id'] },
    { path: ['recipes'], value: {} },
    { path: [], value: {} },
    { path: 'name' },
    { pathPrefix: null },
    { kind: 'replace' },
    { path: ['page'], pathPrefix: ['tokens', 'spacing'], value: Number.NaN },
  ];
  for (const override of overrides) {
    const request = themeRequest(valid);
    expect(await execute({ ...request, input: { ...request.input, ...override } })).toMatchObject({
      ok: false,
    });
  }
  expect(updated).toEqual([]);
});

test('sets and unsets a component recipe override that survives a manifest round trip', async () => {
  const updated: AppManifest[] = [];
  const pathPrefix = ['recipes', 'components', 'Button'];
  const override = ['themes', themeId, ...pathPrefix, 'size'];

  await createExecutor(
    themedManifest,
    updated,
  )(themeRequest({ path: ['size'], pathPrefix, value: 's' }));
  // Save and Reload exchange the draft as JSON and parse it again.
  const reloaded = parseAppManifest(JSON.parse(JSON.stringify(updated.at(-1))));
  if (!reloaded.ok) throw new Error(reloaded.message);
  expect(override.reduce<unknown>(readEntry, reloaded.manifest)).toBe('s');

  const request = themeRequest({ path: ['size'], pathPrefix, value: undefined });
  const unset = { ...request, input: { ...request.input, kind: 'unset' } };
  expect(await createExecutor(reloaded.manifest, updated)(unset)).toEqual({
    data: null,
    ok: true,
  });
  expect(override.reduce<unknown>(readEntry, updated.at(-1))).toBeUndefined();
});

test('persists Card token references, not their values, and unsets back to inherited', async () => {
  const pathPrefix = ['recipes', 'components', 'Card'];
  const recipe = ['themes', themeId, ...pathPrefix];

  for (const [field, reference] of [
    ['padding', 'page'],
    ['padding', 'm'],
    ['radius', 'card'],
    ['radius', 'm'],
  ] as const) {
    const updated: AppManifest[] = [];
    await createExecutor(
      tokenManifest,
      updated,
    )(themeRequest({ path: [field], pathPrefix, value: reference }));
    const reloaded = parseAppManifest(JSON.parse(JSON.stringify(updated.at(-1))));
    if (!reloaded.ok) throw new Error(reloaded.message);
    expect(recipe.reduce<unknown>(readEntry, reloaded.manifest)).toEqual({ [field]: reference });

    const request = themeRequest({ path: [field], pathPrefix, value: undefined });
    const unset = { ...request, input: { ...request.input, kind: 'unset' } };
    expect(await createExecutor(reloaded.manifest, updated)(unset)).toEqual({
      data: null,
      ok: true,
    });
    expect(
      ['themes', themeId, 'recipes'].reduce<unknown>(readEntry, updated.at(-1)),
    ).toBeUndefined();
  }
});

test('keeps a stale Card token reference until it is explicitly replaced or removed', async () => {
  const pathPrefix = ['recipes', 'components', 'Card'];
  const recipe = ['themes', themeId, ...pathPrefix];
  const staleManifest = {
    ...tokenManifest,
    themes: {
      [themeId]: {
        ...tokenTheme,
        recipes: { components: { Card: { radius: 'retired' } } },
      },
    },
  } satisfies AppManifest;
  const updated: AppManifest[] = [];
  const execute = createExecutor(staleManifest, updated);

  expect(
    await execute(themeRequest({ path: ['radius'], pathPrefix, value: 'retired' })),
  ).toMatchObject({ ok: false });
  expect(updated).toEqual([]);

  await execute(themeRequest({ path: ['padding'], pathPrefix, value: 'm' }));
  expect(recipe.reduce<unknown>(readEntry, updated.at(-1))).toEqual({
    padding: 'm',
    radius: 'retired',
  });

  await execute(themeRequest({ path: ['radius'], pathPrefix, value: 'card' }));
  expect(recipe.reduce<unknown>(readEntry, updated.at(-1))).toEqual({ radius: 'card' });

  const request = themeRequest({ path: ['radius'], pathPrefix, value: undefined });
  await execute({ ...request, input: { ...request.input, kind: 'unset' } });
  expect(recipe.reduce<unknown>(readEntry, updated.at(-1))).toBeUndefined();
});

test('rejects unknown token references, pattern recipes and values outside the recipe options', async () => {
  const updated: AppManifest[] = [];
  const execute = createExecutor(tokenManifest, updated);
  const card = ['recipes', 'components', 'Card'];
  const requests = [
    { path: ['radius'], pathPrefix: card, value: 'retired' },
    { path: ['radius'], pathPrefix: card, value: 8 },
    { path: ['padding'], pathPrefix: card, value: 'full' },
    { path: ['size'], pathPrefix: ['recipes', 'patterns', 'Button'], value: 's' },
    { path: ['size'], pathPrefix: ['recipes', 'components', 'Button'], value: 'huge' },
  ];

  for (const mutation of requests) {
    expect(await execute(themeRequest(mutation))).toMatchObject({ ok: false });
  }
  expect(updated).toEqual([]);
});

test('keeps choice recipes editable and token fields read-only when the theme cannot compile', async () => {
  const card = ['recipes', 'components', 'Card'];
  const button = ['recipes', 'components', 'Button'];
  const recipes = { components: { Card: { padding: 'page', radius: 'retired' } } };

  for (const primaryColor of ['#ffff00', '#ffffff', '#000000']) {
    const mode = { harmony: 'analogous', primaryColor } as const;
    const uncompilableManifest = {
      ...themedManifest,
      themes: { [themeId]: { ...activeTheme, dark: mode, light: mode, recipes } },
    } satisfies AppManifest;
    const updated: AppManifest[] = [];
    const execute = createExecutor(uncompilableManifest, updated);

    for (const [field, value] of [
      ['padding', 'm'],
      ['radius', 'card'],
    ]) {
      const request = themeRequest({ path: [field], pathPrefix: card, value });
      expect(await execute(request)).toMatchObject({ ok: false });
      expect(
        await execute({ ...request, input: { ...request.input, kind: 'unset' } }),
      ).toMatchObject({ ok: false });
    }
    expect(updated).toEqual([]);

    expect(await execute(themeRequest({ path: ['size'], pathPrefix: button, value: 's' }))).toEqual(
      { data: null, ok: true },
    );
    expect(
      ['themes', themeId, 'recipes', 'components'].reduce<unknown>(readEntry, updated.at(-1)),
    ).toEqual({ ...recipes.components, Button: { size: 's' } });
  }
});

/*** Build one resolved Theme projection event as Runtime passes it to the host executor. */
function themeRequest(mutation: {
  readonly path: readonly string[];
  readonly pathPrefix: readonly string[];
  readonly value: unknown;
}) {
  return {
    capability: THEME_MUTATION_CAPABILITY as `${string}.${string}`,
    input: request({ kind: 'set', themeId, ...mutation }),
  };
}

/*** Read one nested entry of an updated theme. */
function readEntry(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined;
}

/*** Create the Studio-only executor with a capture port that represents its existing live-draft write. */
function createExecutor(manifestValue: AppManifest, updated: AppManifest[]) {
  return createTemplateManifestMutationExecutor({
    manifest: manifestValue,
    onManifestChange: (next) => updated.push(next),
    projectId,
    revisionId,
  });
}

/*** Add the active project and loaded revision proof required by the host execution boundary. */
function request(payload: Readonly<Record<string, unknown>>) {
  return { ...payload, projectId, revisionId };
}
