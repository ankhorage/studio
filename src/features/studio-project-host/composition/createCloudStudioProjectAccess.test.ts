import { afterEach, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type {
  AuthorizationDecision,
  AuthorizationDecisionRequest,
} from '@ankhorage/contracts/authorization';
import type { Project, ProjectRepository } from '@ankhorage/projects';
import { listTemplates, searchTemplates } from '@ankhorage/templates';

import { createStudioOperationHandlers } from '../application/createStudioOperationHandlers';
import type { CloudStudioCapabilities } from '../ports/CloudStudioCapabilities';
import type { StudioApiRequest } from '../ports/StudioProjectAccess';

import { createCloudStudioProjectAccess } from './createCloudStudioProjectAccess';
import { createStudioApiComposition } from './createStudioApiComposition';

const directories: string[] = [];
const tick = async (): Promise<void> => Promise.resolve();
afterEach(async () => {
  await Promise.all(
    directories.splice(0).map(async (d) => rm(d, { recursive: true, force: true })),
  );
});

type Harness = ReturnType<typeof createHarness>;

/*** Compose a recording fake provider set whose repositories enforce the credential's action. */
function createHarness(
  options: Readonly<{
    deny?: readonly string[];
    issueFails?: boolean;
    tenantId?: string | undefined;
    decide?: () => Promise<AuthorizationDecision>;
  }> = {},
) {
  const events: string[] = [];
  const decisions: AuthorizationDecisionRequest[] = [];
  const issued: AuthorizationDecisionRequest[] = [];
  const stores = new Map<string, Map<string, Project>>();
  const tokens = new Map<string, string>();
  const resources = new Map<string, string>();
  const tenantId = 'tenantId' in options ? options.tenantId : 'tenant-a';

  const capabilities: CloudStudioCapabilities = {
    resolveContextAsync: async () => {
      await tick();
      return tenantId === undefined ? undefined : { principal: { id: 'user-1' }, tenantId };
    },
    authorization: {
      decideAsync: async (request) => {
        await tick();
        events.push(`decide:${request.action}`);
        decisions.push(request);
        if (options.decide !== undefined) return options.decide();
        return { effect: options.deny?.includes(request.action) === true ? 'deny' : 'allow' };
      },
    },
    issueCredentialAsync: async ({ decision, request }) => {
      await tick();
      events.push(`issue:${request.action}`);
      expect(decision.effect).toBe('allow');
      issued.push(request);
      if (options.issueFails === true)
        return { ok: false, error: { code: 'x', message: 'x' } } as never;
      const accessToken = `token-${issued.length}`;
      tokens.set(accessToken, request.action);
      resources.set(accessToken, request.resource.id);
      return { ok: true, data: { accessToken } };
    },
    createRepository: ({ accessToken, tenantId: scoped }) => {
      const store = stores.get(scoped) ?? new Map<string, Project>();
      stores.set(scoped, store);
      const expectAction = (action: string) => {
        if (tokens.get(accessToken) !== action)
          throw new Error(`credential for ${String(tokens.get(accessToken))} cannot ${action}`);
      };
      const resourceFilter = (id: string) =>
        tokens.get(accessToken) === 'projects.list' ||
        resources.get(accessToken) === `${scoped}:${id}`;
      const repository: ProjectRepository = {
        createAsync: async (project) => {
          await tick();
          expectAction('projects.create');
          events.push('write:create');
          if (store.has(project.id)) throw new Error('duplicate');
          store.set(project.id, project);
        },
        readAsync: async (id) => {
          await tick();
          if (
            ![
              'projects.create',
              'projects.materialize',
              'projects.read',
              'projects.reload',
              'projects.restore',
              'projects.revision',
            ].includes(tokens.get(accessToken) ?? '')
          )
            throw new Error('credential cannot read');
          return resourceFilter(id) ? (store.get(id) ?? null) : null;
        },
        listAsync: async () => {
          await tick();
          const action = tokens.get(accessToken);
          if (action !== 'projects.list' && action !== 'projects.create')
            throw new Error(`credential for ${String(action)} cannot projects.list`);
          // Row-level security: a create credential selects only its exact record.
          return [...store.values()].filter(
            (p) => action === 'projects.list' || resourceFilter(p.id),
          );
        },
        updateAsync: async (id, update) => {
          await tick();
          expect(['projects.restore', 'projects.save']).toContain(tokens.get(accessToken) ?? '');
          events.push(`write:${String(tokens.get(accessToken)).replace('projects.', '')}`);
          const current = store.get(id);
          if (current === undefined) return null;
          const next = update(current);
          store.set(id, next);
          return next;
        },
        deleteAsync: async (id) => {
          await tick();
          expectAction('projects.delete');
          events.push('write:delete');
          if (!resourceFilter(id)) return null;
          const project = store.get(id) ?? null;
          store.delete(id);
          return project;
        },
      };
      return repository;
    },
    allocateWorkspaceAsync: async ({ projectId, tenantId: scoped }) => {
      events.push(`workspace:${scoped}:${projectId}`);
      const directory = await mkdtemp(join(tmpdir(), 'studio-host-'));
      directories.push(directory);
      return directory;
    },
  };
  return { capabilities, decisions, events, issued, stores };
}

const request = (overrides: Partial<StudioApiRequest> = {}): StudioApiRequest => ({
  headers: {},
  params: {},
  ...overrides,
});
const [firstTemplate] = listTemplates();
const template = { category: firstTemplate.category, slug: firstTemplate.slug };

/*** Create handlers over a harness. */
const handlersOf = (harness: Harness) =>
  createStudioOperationHandlers(createCloudStudioProjectAccess(harness.capabilities));

test('fails closed at composition when a required capability is missing', () => {
  const { capabilities } = createHarness();
  expect(() =>
    createCloudStudioProjectAccess({ ...capabilities, issueCredentialAsync: undefined } as never),
  ).toThrow('issueCredentialAsync');
  expect(() =>
    createCloudStudioProjectAccess({ ...capabilities, authorization: undefined } as never),
  ).toThrow('authorization.decideAsync');
});

test('keeps project updates unavailable when cloud ownership cannot resolve an existing materialization', async () => {
  const harness = createHarness();
  const access = createCloudStudioProjectAccess(harness.capabilities);
  const session = await access.beginAsync(request());
  if (!session.ok) throw new Error('Expected a verified cloud session.');

  expect(await session.value.resolveMaterializedProjectRootAsync('project-a')).toEqual({
    denial: { body: { error: 'unavailable' }, status: 503 },
    ok: false,
  });
  expect(harness.events).toEqual([]);
});

test('rejects unauthenticated requests before any authorization or persistence', async () => {
  const harness = createHarness({ tenantId: undefined });
  const response = await handlersOf(harness)['projects.list'](request());
  expect(response.status).toBe(401);
  expect(harness.events).toEqual([]);
});

test('inspects a published template through its canonical manifest and asset artifact', async () => {
  const response = await handlersOf(createHarness())['templates.inspect'](
    request({ params: template }),
  );

  expect(response.status ?? 200).toBe(200);
  expect(response.body).toMatchObject({
    category: template.category,
    manifest: { metadata: { slug: template.slug } },
    slug: template.slug,
  });
  expect((response.body as { assets: unknown[] }).assets).toBeArray();
});

test('searches the published template catalog through the declared host query', async () => {
  const response = await handlersOf(createHarness())['templates.list'](
    request({ query: { query: firstTemplate.slug } }),
  );

  expect(response.status ?? 200).toBe(200);
  expect(response.body).toEqual(
    searchTemplates(firstTemplate.slug).map(({ category, name, selector, slug }) => ({
      category,
      categoryLabel: expect.any(String) as unknown,
      name,
      selector,
      slug,
    })),
  );
});

test('requires an explicit allow before issuing a credential or touching persistence', async () => {
  for (const effect of [{ effect: 'deny' }, { effect: 'permit' }, {}] as const) {
    const harness = createHarness({
      decide: async () => {
        await tick();
        return effect as never;
      },
    });
    const response = await handlersOf(harness)['projects.list'](request());
    expect(response.status).toBe(403);
    expect(harness.events).toEqual(['decide:projects.list']);
    expect(harness.stores.size).toBe(0);
  }
});

test('refuses a missing decision as unavailable', async () => {
  const harness = createHarness({
    decide: async () => {
      await tick();
      return undefined as never;
    },
  });
  expect((await handlersOf(harness)['projects.list'](request())).status).toBe(503);
  expect(harness.issued).toEqual([]);
});

test('maps provider failures to a closed 503 without persistence access', async () => {
  const throwing = createHarness({
    decide: async () => {
      await tick();
      throw new Error('pdp down');
    },
  });
  expect((await handlersOf(throwing)['projects.list'](request())).status).toBe(503);
  const noCredential = createHarness({ issueFails: true });
  expect((await handlersOf(noCredential)['projects.list'](request())).status).toBe(503);
  expect(noCredential.stores.size).toBe(0);
});

test('binds the exact tenant resource and ignores request-supplied tenant data', async () => {
  const harness = createHarness();
  await handlersOf(harness)['projects.list'](
    request({ headers: { 'x-tenant-id': 'tenant-b' }, params: { tenantId: 'tenant-b' } }),
  );
  expect(harness.decisions).toHaveLength(1);
  expect(harness.decisions[0]).toMatchObject({
    action: 'projects.list',
    principal: { id: 'user-1' },
    resource: { id: 'tenant-a', kind: 'tenant' },
  });
  expect(harness.issued[0]).toBe(harness.decisions[0]);
});

test('binds the exact tenant-qualified project resource for read, save, reload and delete', async () => {
  const harness = createHarness();
  const handlers = handlersOf(harness);
  const params = { projectId: 'demo' };
  await handlers['projects.read'](request({ params }));
  await handlers['projects.reload'](request({ params }));
  await handlers['projects.save'](
    request({ params, body: { expectedRevisionId: 'r1', manifest: {} } }),
  );
  await handlers['projects.delete'](request({ params }));
  expect(harness.decisions.map((d) => [d.action, d.resource.kind, d.resource.id])).toEqual([
    ['projects.read', 'project', 'tenant-a:demo'],
    ['projects.reload', 'project', 'tenant-a:demo'],
    ['projects.save', 'project', 'tenant-a:demo'],
    ['projects.delete', 'project', 'tenant-a:demo'],
  ]);
});

test('deletes only an authorized project and retains other projects', async () => {
  const harness = createHarness();
  const handlers = handlersOf(harness);
  await handlers['projects.create'](request({ body: { name: 'First', template } }));
  await handlers['projects.create'](request({ body: { name: 'Second', template } }));

  const deleted = await handlers['projects.delete'](request({ params: { projectId: 'first' } }));

  expect(deleted.body).toMatchObject({ id: 'first', name: 'First' });
  expect(harness.events).toContain('write:delete');
  expect([...(harness.stores.get('tenant-a')?.keys() ?? [])]).toEqual(['second']);

  const denied = createHarness({ deny: ['projects.delete'] });
  await handlersOf(denied)['projects.create'](request({ body: { name: 'Protected', template } }));
  const refused = await handlersOf(denied)['projects.delete'](
    request({ params: { projectId: 'protected' } }),
  );
  expect(refused.status).toBe(403);
  expect(denied.stores.get('tenant-a')?.has('protected')).toBe(true);
  expect(denied.events).not.toContain('write:delete');
});

test('reads immutable history, restores as a new revision and rejects a stale restore pointer', async () => {
  const harness = createHarness();
  const handlers = handlersOf(harness);
  const params = { projectId: 'demo' };
  await handlers['projects.create'](request({ body: { name: 'Demo', template } }));
  const initial = harness.stores.get('tenant-a')?.get('demo');
  if (initial?.manifest.draft === null || initial === undefined)
    throw new Error('expected project');
  const firstRevisionId = initial.manifest.draft.revisionId;
  const originalManifest = initial.manifest.draft.manifest;
  await handlers['projects.save'](
    request({
      params,
      body: {
        expectedRevisionId: firstRevisionId,
        manifest: {
          ...originalManifest,
          metadata: { ...originalManifest.metadata, name: 'Changed project' },
        },
      },
    }),
  );
  const changed = harness.stores.get('tenant-a')?.get('demo');
  if (changed?.manifest.draft === null || changed === undefined)
    throw new Error('expected saved project');
  const currentRevisionId = changed.manifest.draft.revisionId;

  harness.decisions.splice(0);
  const history = await handlers['projects.reload'](request({ params }));
  const revision = await handlers['projects.revision'](
    request({ params: { ...params, revisionId: firstRevisionId } }),
  );
  const restored = await handlers['projects.restore'](
    request({
      params,
      body: { expectedRevisionId: currentRevisionId, revisionId: firstRevisionId },
    }),
  );
  const restoredProject = harness.stores.get('tenant-a')?.get('demo');
  if (restoredProject?.manifest.draft === null || restoredProject === undefined)
    throw new Error('expected restored project');

  expect(history.body).toMatchObject({
    revisions: [{ id: firstRevisionId }, { id: currentRevisionId }],
  });
  expect(revision.body).toMatchObject({ id: firstRevisionId, manifest: originalManifest });
  expect(restored.status ?? 200).toBe(200);
  expect(restoredProject.manifest.revisions).toHaveLength(3);
  expect(restoredProject.manifest.draft.revisionId).not.toBe(firstRevisionId);
  expect(restoredProject.manifest.draft.manifest).toEqual(originalManifest);
  expect(
    (
      await handlers['projects.restore'](
        request({
          params,
          body: { expectedRevisionId: currentRevisionId, revisionId: firstRevisionId },
        }),
      )
    ).status,
  ).toBe(409);
  expect(restoredProject.manifest.revisions).toHaveLength(3);
  expect(harness.decisions.map((decision) => decision.action)).toEqual([
    'projects.reload',
    'projects.revision',
    'projects.restore',
    'projects.restore',
  ]);
});

test('materializes an immutable revision through its persisted template provenance', async () => {
  const harness = createHarness();
  const handlers = handlersOf(harness);
  await handlers['projects.create'](request({ body: { name: 'Demo', template } }));
  const project = harness.stores.get('tenant-a')?.get('demo');
  if (project?.manifest.draft === null || project === undefined)
    throw new Error('expected project');
  expect(project.template).toEqual({
    category: template.category,
    selector: firstTemplate.selector,
    slug: template.slug,
  });

  harness.decisions.splice(0);
  harness.events.splice(0);
  const response = await handlers['projects.materialize'](
    request({ params: { projectId: project.id, revisionId: project.manifest.draft.revisionId } }),
  );

  expect(response.status ?? 200).toBe(200);
  expect(response.body).toMatchObject({ id: project.manifest.draft.revisionId });
  expect(harness.decisions.map((decision) => decision.action)).toEqual(['projects.materialize']);
  expect(harness.events).toContain('workspace:tenant-a:demo');
});

test('keeps legacy projects without verified provenance unavailable for materialization', async () => {
  const harness = createHarness();
  const handlers = handlersOf(harness);
  await handlers['projects.create'](request({ body: { name: 'Legacy', template } }));
  const persisted = harness.stores.get('tenant-a')?.get('legacy');
  if (persisted?.manifest.draft === null || persisted === undefined)
    throw new Error('expected project');
  const { revisionId } = persisted.manifest.draft;
  const { template: _template, ...project } = persisted;
  harness.stores.set('tenant-a', new Map([[project.id, project]]));
  harness.events.splice(0);

  const response = await handlers['projects.materialize'](
    request({ params: { projectId: project.id, revisionId } }),
  );

  expect(response).toEqual({
    body: { error: 'project_materialization_unavailable' },
    status: 501,
  });
  expect(harness.events).not.toContain('workspace:tenant-a:legacy');
});

test('rejects non-canonical project identities before authorization', async () => {
  const harness = createHarness();
  for (const projectId of ['Demo', '../other', 'a:b', 'demo/x', '']) {
    const response = await handlersOf(harness)['projects.read'](request({ params: { projectId } }));
    expect(response.status).toBe(404);
  }
  expect(harness.events).toEqual([]);
});

test('rejects tenant identifiers that cannot qualify a project identity', async () => {
  for (const tenantId of ['', '  ', 'a:b']) {
    const harness = createHarness({ tenantId });
    const response = await handlersOf(harness)['projects.read'](
      request({ params: { projectId: 'demo' } }),
    );
    expect(response.status).toBe(401);
    expect(harness.events).toEqual([]);
  }
});

test('isolates tenants: another tenant cannot read a project', async () => {
  const owner = createHarness({ tenantId: 'tenant-a' });
  const created = await handlersOf(owner)['projects.create'](
    request({ body: { name: 'Demo', template } }),
  );
  expect(created.status).toBe(201);

  const other = createHarness({ tenantId: 'tenant-b' });
  const read = await handlersOf(other)['projects.read'](request({ params: { projectId: 'demo' } }));
  expect(read.status).toBe(404);
  expect(owner.stores.get('tenant-a')?.has('demo')).toBe(true);
  expect(other.stores.get('tenant-a')).toBeUndefined();
});

test('authorizes create, save and materialize before the first side effect, with scoped credentials', async () => {
  const harness = createHarness();
  const response = await handlersOf(harness)['projects.create'](
    request({ body: { name: 'My Demo', template } }),
  );
  expect(response.status).toBe(201);
  expect(harness.decisions.map((d) => [d.action, d.resource.id])).toEqual([
    ['projects.create', 'tenant-a:my-demo'],
    ['projects.save', 'tenant-a:my-demo'],
    ['projects.materialize', 'tenant-a:my-demo'],
    ['projects.read', 'tenant-a:my-demo'],
  ]);
  expect(harness.issued.map((r) => r.action)).toEqual([
    'projects.create',
    'projects.save',
    'projects.read',
  ]);
  const firstWrite = harness.events.indexOf('write:create');
  expect(harness.events.slice(0, firstWrite).filter((e) => e.startsWith('decide:'))).toHaveLength(
    4,
  );
  expect(harness.events.indexOf('workspace:tenant-a:my-demo')).toBeGreaterThan(
    harness.events.indexOf('write:save'),
  );
});

test.each(['projects.save', 'projects.materialize', 'projects.read'])(
  'a denied %s blocks project creation before any side effect',
  async (action) => {
    const harness = createHarness({ deny: [action] });
    const response = await handlersOf(harness)['projects.create'](
      request({ body: { name: 'Demo', template } }),
    );
    expect(response.status).toBe(403);
    expect(harness.issued).toEqual([]);
    expect(harness.events.some((e) => e.startsWith('write:') || e.startsWith('workspace:'))).toBe(
      false,
    );
    expect(harness.stores.size).toBe(0);
  },
);

test('a create credential cannot be reused for save', async () => {
  const harness = createHarness();
  const access = createCloudStudioProjectAccess(harness.capabilities);
  const session = await access.beginAsync(request());
  if (!session.ok) throw new Error('expected session');
  const grant = await session.value.authorizeAsync({
    action: 'projects.create',
    scope: { kind: 'project', projectId: 'demo' },
  });
  if (!grant.ok) throw new Error('expected grant');
  const repository = await grant.value.openRepositoryAsync();
  if (!repository.ok) throw new Error('expected repository');
  const outcome = await repository.value
    .updateAsync('demo', (p) => p)
    .then(
      () => 'resolved',
      (error: unknown) => String(error),
    );
  expect(outcome).not.toBe('resolved');
  expect(outcome).not.toContain('credential for');
});

test('rejects invalid project names and unknown templates before authorization', async () => {
  const harness = createHarness();
  const handlers = handlersOf(harness);
  expect(
    (await handlers['projects.create'](request({ body: { name: '!!!', template } }))).status,
  ).toBe(400);
  expect(
    (
      await handlers['projects.create'](
        request({ body: { name: 'x', template: { category: 'no', slug: 'no' } } }),
      )
    ).status,
  ).toBe(400);
  expect(harness.events).toEqual([]);
});

/*** Run one request through the composed gate and then its operation handler like the runtime does. */
async function runThroughRuntimeAsync(
  harness: Harness,
  operationId: 'projects.list',
  apiRequest: StudioApiRequest,
) {
  const composition = createStudioApiComposition({
    access: createCloudStudioProjectAccess(harness.capabilities),
  });
  const gate = await composition.authorizeAsync({
    binding: { operationId },
    context: composition.context,
    request: apiRequest,
  } as never);
  const resolved = composition.resolveHandler({
    binding: { operationId, operation: { intent: 'read' }, method: 'GET' },
    declaration: { operationId, capability: operationId },
    context: composition.context,
  } as never);
  const response = gate ? await resolved?.handler(apiRequest as never, {} as never) : undefined;
  return { gate, response };
}

test('resolves the verified context once per request across the gate and the handler', async () => {
  const harness = createHarness();
  let resolutions = 0;
  const counting = {
    ...harness.capabilities,
    resolveContextAsync: async (incoming: StudioApiRequest) => {
      resolutions += 1;
      return harness.capabilities.resolveContextAsync(incoming);
    },
  };
  const counted = { ...harness, capabilities: counting };
  const first = request();
  const result = await runThroughRuntimeAsync(counted, 'projects.list', first);
  expect(result.gate).toBe(true);
  expect(result.response?.status ?? 200).toBe(200);
  expect(resolutions).toBe(1);
  await runThroughRuntimeAsync(counted, 'projects.list', request());
  expect(resolutions).toBe(2);
});

test('reuses one request-scoped context: a later change cannot alter an admitted request', async () => {
  const harness = createHarness();
  let tenant = 'tenant-a';
  const capabilities: CloudStudioCapabilities = {
    ...harness.capabilities,
    resolveContextAsync: () => Promise.resolve({ principal: { id: 'user-1' }, tenantId: tenant }),
  };
  const composition = createStudioApiComposition({
    access: createCloudStudioProjectAccess(capabilities),
  });
  const incoming = request();
  const gate = { binding: {}, context: composition.context, request: incoming } as never;
  expect(await composition.authorizeAsync(gate)).toBe(true);
  tenant = 'tenant-b';
  expect(await composition.authorizeAsync(gate)).toBe(true);
  expect(
    await composition.authorizeAsync({ ...(gate as object), request: request() } as never),
  ).toBe(true);
});

test('the request gate admits only requests whose verified context resolves', async () => {
  const denied = await runThroughRuntimeAsync(
    createHarness({ tenantId: undefined }),
    'projects.list',
    request(),
  );
  expect(denied.gate).toBe(false);
  expect(denied.response).toBeUndefined();
});

test('refuses malformed contexts before authorization or persistence', async () => {
  const malformed: unknown[] = [
    null,
    'user',
    { tenantId: 'tenant-a' },
    { principal: 'user-1', tenantId: 'tenant-a' },
    { principal: { id: 7 }, tenantId: 'tenant-a' },
    { principal: { id: 'user-1' }, tenantId: 5 },
    { principal: { id: 'user-1' } },
    { principal: { id: 'user-1' }, tenantId: 'tenant-a', attributes: 'x' },
  ];
  for (const value of malformed) {
    const harness = createHarness();
    const capabilities = {
      ...harness.capabilities,
      resolveContextAsync: () => Promise.resolve(value as never),
    };
    const response = await createStudioOperationHandlers(
      createCloudStudioProjectAccess(capabilities),
    )['projects.list'](request());
    expect([401, 503]).toContain(response.status ?? 0);
    expect(harness.events).toEqual([]);
    expect(harness.stores.size).toBe(0);
  }
});

/*** Build an object whose property is an accessor rather than plain data. */
const withAccessor = (): Record<string, unknown> =>
  Object.defineProperty({}, 'secret', { enumerable: true, get: () => 'x' });
/*** Build a self-referencing attribute record. */
const cyclic = (): Record<string, unknown> => {
  const value: Record<string, unknown> = {};
  value.self = value;
  return value;
};

test('refuses malformed optional principal and attribute fields before any side effect', async () => {
  const principal = { id: 'user-1' };
  const malformed: unknown[] = [
    { principal: { ...principal, roles: 'admin' }, tenantId: 'tenant-a' },
    { principal: { ...principal, roles: ['admin', 7] }, tenantId: 'tenant-a' },
    { principal: { ...principal, roles: { 0: 'admin' } }, tenantId: 'tenant-a' },
    { principal: { ...principal, roles: [null] }, tenantId: 'tenant-a' },
    { principal: { ...principal, attributes: 'x' }, tenantId: 'tenant-a' },
    { principal: { ...principal, attributes: ['x'] }, tenantId: 'tenant-a' },
    { principal: { ...principal, attributes: { team: () => 'x' } }, tenantId: 'tenant-a' },
    {
      principal: { ...principal, attributes: { nested: { n: Number.NaN } } },
      tenantId: 'tenant-a',
    },
    {
      principal: { ...principal, attributes: { nested: [{ u: undefined }] } },
      tenantId: 'tenant-a',
    },
    { principal: { ...principal, attributes: { when: new Date() } }, tenantId: 'tenant-a' },
    { principal: { ...principal, attributes: cyclic() }, tenantId: 'tenant-a' },
    { principal: { ...principal, attributes: withAccessor() }, tenantId: 'tenant-a' },
    { principal, tenantId: 'tenant-a', attributes: { nested: { deep: Symbol('x') } } },
    { principal, tenantId: 'tenant-a', attributes: { list: [1, { fn: () => 1 }] } },
    { principal, tenantId: 'tenant-a', attributes: cyclic() },
    { principal, tenantId: 'tenant-a', attributes: null },
  ];
  for (const value of malformed) {
    const harness = createHarness();
    const capabilities = {
      ...harness.capabilities,
      resolveContextAsync: () => Promise.resolve(value as never),
    };
    const response = await createStudioOperationHandlers(
      createCloudStudioProjectAccess(capabilities),
    )['projects.list'](request());
    expect(response.status).toBe(503);
    expect(harness.events).toEqual([]);
    expect(harness.decisions).toEqual([]);
    expect(harness.stores.size).toBe(0);
  }
});

test('keeps an independent immutable snapshot of nested context across every decision', async () => {
  const harness = createHarness();
  const source = {
    principal: {
      id: 'user-1',
      roles: ['editor'],
      attributes: { team: { name: 'blue', tags: ['a'] } },
    },
    tenantId: 'tenant-a',
    attributes: { ip: { range: ['10.0.0.1'] } },
  };
  const access = createCloudStudioProjectAccess({
    ...harness.capabilities,
    resolveContextAsync: () => Promise.resolve(source),
  });
  const begun = await access.beginAsync(request());
  if (!begun.ok) throw new Error('expected a session');
  const operation = { action: 'projects.list', scope: { kind: 'tenant' } } as const;
  expect((await begun.value.authorizeAsync(operation)).ok).toBe(true);

  // Mutating every nested level of the resolved source cannot reach later decisions.
  source.principal.roles.push('admin');
  source.principal.attributes.team.name = 'red';
  source.principal.attributes.team.tags.push('b');
  source.attributes.ip.range.push('10.0.0.2');
  expect((await begun.value.authorizeAsync(operation)).ok).toBe(true);

  const expected = {
    principal: {
      id: 'user-1',
      roles: ['editor'],
      attributes: { team: { name: 'blue', tags: ['a'] } },
    },
    context: { ip: { range: ['10.0.0.1'] } },
  };
  expect(harness.decisions).toHaveLength(2);
  for (const decision of harness.decisions) {
    expect(decision.principal).toEqual(expected.principal);
    expect(decision.context).toEqual(expected.context);
  }
});

test('freezes the snapshot so a provider cannot alter later decisions or credentials', async () => {
  const harness = createHarness();
  const seen: AuthorizationDecisionRequest[] = [];
  const access = createCloudStudioProjectAccess({
    ...harness.capabilities,
    resolveContextAsync: () =>
      Promise.resolve({
        principal: { id: 'user-1', roles: ['editor'], attributes: { team: { name: 'blue' } } },
        tenantId: 'tenant-a',
        attributes: { nested: { list: [1] } },
      }),
    authorization: {
      decideAsync: (incoming) => {
        seen.push(incoming);
        const attempts = [
          () => ((incoming as { action: string }).action = 'projects.delete'),
          () => (incoming.principal.roles as string[]).push('admin'),
          () => ((incoming.principal.attributes as { team: { name: string } }).team.name = 'red'),
          () => (incoming.context as { nested: { list: number[] } }).nested.list.push(2),
          () => ((incoming.resource as { id: string }).id = 'tenant-b'),
        ];
        for (const attempt of attempts) expect(attempt).toThrow();
        return Promise.resolve({ effect: 'allow' });
      },
    },
  });
  const begun = await access.beginAsync(request());
  if (!begun.ok) throw new Error('expected a session');
  const operation = { action: 'projects.list', scope: { kind: 'tenant' } } as const;
  expect((await begun.value.authorizeAsync(operation)).ok).toBe(true);
  expect((await begun.value.authorizeAsync(operation)).ok).toBe(true);
  expect(seen).toHaveLength(2);
  expect(seen[1]?.principal).toEqual({
    id: 'user-1',
    roles: ['editor'],
    attributes: { team: { name: 'blue' } },
  });
  expect(seen[1]?.resource.id).toBe('tenant-a');
});

test('refuses malformed credential results without creating a repository', async () => {
  const malformed: unknown[] = [
    undefined,
    null,
    { ok: true },
    { data: null, ok: true },
    { ok: true, data: { accessToken: '' } },
    { ok: true, data: { accessToken: 5 } },
    { ok: false, data: { accessToken: 'token' } },
  ];
  for (const value of malformed) {
    const harness = createHarness();
    let created = 0;
    const capabilities = {
      ...harness.capabilities,
      issueCredentialAsync: () => Promise.resolve(value as never),
      createRepository: () => {
        created += 1;
        return {} as never;
      },
    };
    const response = await createStudioOperationHandlers(
      createCloudStudioProjectAccess(capabilities),
    )['projects.list'](request());
    expect(response.status).toBe(503);
    expect(created).toBe(0);
  }
});

test('refuses malformed repositories as unavailable', async () => {
  for (const value of [undefined, null, {}, { ...{ createAsync: () => undefined } }]) {
    const harness = createHarness();
    const capabilities = { ...harness.capabilities, createRepository: () => value as never };
    const response = await createStudioOperationHandlers(
      createCloudStudioProjectAccess(capabilities),
    )['projects.list'](request());
    expect(response.status).toBe(503);
  }
});

test('refuses malformed workspaces before materialization', async () => {
  for (const value of [undefined, null, 5, '', '  ']) {
    const harness = createHarness();
    const capabilities = {
      ...harness.capabilities,
      allocateWorkspaceAsync: () => Promise.resolve(value as never),
    };
    const response = await createStudioOperationHandlers(
      createCloudStudioProjectAccess(capabilities),
    )['projects.create'](request({ body: { name: 'Demo', template } }));
    expect(response.status).toBe(503);
    expect(harness.events.some((event) => event.startsWith('workspace:'))).toBe(false);
  }
});

test('sanitizes provider exceptions from cloud repositories', async () => {
  const harness = createHarness();
  const capabilities: CloudStudioCapabilities = {
    ...harness.capabilities,
    createRepository: () => ({
      createAsync: () => Promise.resolve(),
      deleteAsync: () => Promise.resolve(null),
      listAsync: () => Promise.reject(new Error('postgres://user:secret@db.internal failed')),
      readAsync: () => Promise.resolve(null),
      updateAsync: () => Promise.resolve(null),
    }),
  };
  const { response } = await runThroughRuntimeAsync(
    { ...harness, capabilities },
    'projects.list',
    request(),
  );
  expect(response?.status).toBe(500);
  expect(JSON.stringify(response)).not.toContain('secret');
  expect(JSON.stringify(response)).not.toContain('db.internal');
});
