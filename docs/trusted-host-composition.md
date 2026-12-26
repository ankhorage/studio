# Provider-neutral trusted-host composition

The Studio API handlers (`src/features/studio-project-host`) are the same for local and online
operation. Only the injected access composition differs.

- **Local** (`createLocalStudioProjectAccess`, used by `src/server.ts`) keeps the loopback-only
  workspace: one local repository and per-project directories under `.studio-data`. Each immutable
  revision is materialized into its own directory and published only when complete. Materializing an
  existing revision selects it again unchanged; nothing is deleted. Project updates run against the
  most recently materialized revision.
- **Online** (`createCloudStudioProjectAccess`) requires every capability below. A missing capability
  throws at composition time; it never falls back to local authorization or persistence.

## Injected capabilities (`CloudStudioCapabilities`)

| Capability | Responsibility |
| --- | --- |
| `resolveContextAsync` | Authenticate the request and resolve the server-verified principal and tenant. |
| `authorization.decideAsync` | Evaluate the exact action and resource (Contracts `AuthorizationDecisionRequest` / `AuthorizationDecision`). Only `effect: 'allow'` proceeds. |
| `issueCredentialAsync` | Issue one operation-scoped credential from the request and its allow decision. |
| `createRepository` | Build a `ProjectRepository` scoped to the verified tenant and that credential. |
| `allocateWorkspaceAsync` | Allocate an isolated trusted materialization workspace for one tenant project. |

Concrete providers (for example `@ankhorage/auth-supabase`, `@ankhorage/authz-cerbos`,
`@ankhorage/db-supabase`) are constructed only by the composition adapter that supplies these
capabilities; Studio does not import them.

## Operation mapping

Actions and resources follow `docs/supabase-project-tenant-membership-decision.md`. Project
resources are `tenantId:projectId`; the tenant always comes from the verified context, never from the
request. A failed or malformed provider answer is refused with `503`, a missing context with `401`,
and any decision other than an explicit allow with `403`.

`projects.create` derives the identity with the published Projects `deriveProjectIdentity`, then
decides `projects.create`, `projects.save`, `projects.materialize` and `projects.read` for that
exact resource before the first side effect. Credentials are issued per step from its own decision:
the create credential never performs the save, and materialization reads the stored revision with the
`projects.read` credential.

## Request-scoped context and HTTP refusals

The published API runtime calls the host `authorizeAsync` gate and then the operation handler with
the same request object. `createStudioApiComposition` wraps the access composition so the verified
principal and tenant are resolved exactly once per request: the gate and the handler share that
request's session. The session is keyed by the request object, so nothing is shared between requests
or callers. The gate is deny-by-default: it admits a request only when its verified context resolves.

The published runtime answers every gate refusal itself with `403` and
`{ "error": { "code": "forbidden", "operationId": "<id>" } }`, whatever the cause. A missing context
(`401`) or an unavailable provider (`503`) is therefore visible as `403` at the HTTP boundary and the
handler never runs. The `401`, `403` and `503` bodies of the access composition surface only for
refusals raised after the gate, such as a denied decision for the exact action and resource.

## Capability boundary validation

Results of the injected capabilities are validated before use and fail closed without touching
persistence or materialization: a malformed context is refused (`401` for a blank principal or
unqualifying tenant, `503` for any other malformed shape), a malformed decision, credential result,
repository or workspace is refused with `503`. Exceptions thrown by a cloud repository are replaced
with a generic message so provider detail never reaches the caller; the local composition keeps its
existing error behavior.
