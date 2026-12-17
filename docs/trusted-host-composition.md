# Provider-neutral trusted-host composition

The Studio API handlers (`src/features/studio-project-host`) are the same for local and online
operation. Only the injected access composition differs.

- **Local** (`createLocalStudioProjectAccess`, used by `src/server.ts`) keeps the loopback-only
  workspace: one local repository and per-project directories under `.studio-data`.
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
