import { expect, test } from 'bun:test';

import { type AppManifest, parseAppManifest } from '@ankhorage/contracts';

import manifest from '@/ankh.manifest';

import { MASTER_DETAIL_MUTATION_CAPABILITY } from '../constants/authoringMutation';
import { createAuthoringSurfaces } from '../domain/createAuthoringSurfaces';
import { createLiveAuthoringConfiguration } from '../domain/createLiveAuthoringConfiguration';
import { createStackNavigatorStatePath } from '../domain/createStackNavigatorStatePath';
import { listStackNavigatorPaths } from '../domain/listStackNavigatorPaths';

import { createTemplateManifestMutationExecutor } from './createTemplateManifestMutationExecutor';

const projectId = 'studio-project';
const revisionId = 'revision-1';
const [master, detail] = Object.values(manifest.screens);
const stack = {
  type: 'stack' as const,
  initialRouteName: 'companies',
  routes: [
    { name: 'companies', path: '/companies', screenId: master.id },
    { name: 'companies/[companyId]', path: '/companies/:companyId', screenId: detail.id },
  ],
};
const project: AppManifest = {
  ...manifest,
  navigator: {
    type: 'tabs',
    initialRouteName: 'home',
    routes: [{ name: 'home', navigator: stack }],
  },
};
const relationship = {
  masterRouteName: 'companies',
  detailRouteName: 'companies/[companyId]',
  presentation: { compact: 'stack', expanded: 'stack', medium: 'stack' },
} as const;

test('offers the master-detail route once per manifest Stack and projects the selected one', () => {
  const stackPaths = listStackNavigatorPaths(project.navigator);
  const configuration = createLiveAuthoringConfiguration(
    project,
    projectId,
    revisionId,
    { navigatorPath: ['home'] },
    true,
  );

  expect(parseAppManifest(project).ok).toBe(true);
  expect(stackPaths).toEqual([['home']]);
  expect(createStackNavigatorStatePath(project.navigator, ['home'])).toEqual([
    'navigator',
    'routes',
    '0',
    'navigator',
  ]);
  expect(createAuthoringSurfaces(configuration.routes, { stackPaths })).toContainEqual({
    label: 'home stack',
    navigatorPath: ['home'],
    params: {},
    routeId: 'master-detail',
    tab: 'navigation',
  });
  expect(configuration.routes.find(({ id }) => id === 'master-detail')?.availability).toBe(
    'manifest-ready',
  );
  expect(configuration.screens['master-detail']).toBeDefined();
  expect(configuration.manifestMutationCapabilities).toContain(MASTER_DETAIL_MUTATION_CAPABILITY);
});

test('writes one relationship through Templates and keeps routes and screens after reload', async () => {
  const updated: AppManifest[] = [];
  const submit = createTemplateManifestMutationExecutor({
    manifest: project,
    onManifestChange: (next) => updated.push(next),
    projectId,
    revisionId,
  });

  expect(
    await submit({
      capability: MASTER_DETAIL_MUTATION_CAPABILITY,
      input: {
        projectId,
        revisionId,
        navigatorPath: ['home'],
        kind: 'set',
        path: ['masterDetail'],
        value: relationship,
      },
    }),
  ).toMatchObject({ ok: true });
  const reloaded = parseAppManifest(JSON.parse(JSON.stringify(updated[0])) as unknown);
  if (!reloaded.ok) throw new Error('Expected the authored manifest to reload.');

  expect(reloaded.manifest.navigator.routes[0]?.navigator).toEqual({
    ...stack,
    masterDetail: relationship,
  });
  expect(reloaded.manifest.screens).toEqual(project.screens);
});
