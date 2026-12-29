# Supabase project authorization decision

The application-owned `public.projects` migrations persist the published
`@ankhorage/projects` record envelope:

- `id`: tenant-qualified text primary key, `tenantId:projectId`
- `tenantId`: text
- `incarnation`: UUID-compatible record identity
- `version`: integer
- `project`: JSONB

Studio remains provider-neutral for authentication, authorization, project ownership, and tenant
access. A Supabase membership table is neither required nor the canonical authorization model.

The published provider boundaries establish these responsibilities:

- `@ankhorage/auth` authenticates a caller through its provider-neutral server-caller port.
- A configured authentication adapter, such as `@ankhorage/auth-supabase`, verifies the opaque
  credential at the server boundary.
- The configured authorization provider decides project and tenant operations from a
  server-resolved principal, resource, and tenant context. It also authorizes permission grants
  and revocations.
- `@ankhorage/projects` receives a server-verified tenant ID and remains independent of both
  providers.
- `@ankhorage/db-supabase` can issue a short-lived, operation-scoped credential from an
  explicit provider `allow` decision. It carries a dedicated technical database role and a signed
  `ankh_authz` claim with the exact action and resource. The trusted host forwards that credential
  as the adapter's caller-scoped `accessToken`, so RLS evaluates it rather than the anonymous role.

## Database enforcement

The schema provisions `ankh_projects_enforcer`, a no-login, non-inheriting role with no
administrative attributes and no `BYPASSRLS`. PostgREST may switch into it through the existing
`authenticator` role. It receives only schema usage plus `SELECT`, `INSERT`, `DELETE`, and
column-limited `UPDATE (version, project)` on `public.projects`. In particular, it cannot change
`id`, `tenantId`, or `incarnation`. Direct `anon` and `authenticated` access remains revoked.

Every policy requires `ankh_authz.effect = allow`, the expected action, and the matching resource
kind and ID. The resource values below are exact strings supplied by the trusted host; they are not
derived from browser input or Supabase membership data.

| Existing Studio Projects API | Credential action | Credential resource | Database allowance |
| --- | --- | --- | --- |
| `projects.list` | `projects.list` | `{ kind: 'tenant', id: tenantId }` | Select only rows with that `tenantId`. |
| `projects.create` | `projects.create` | `{ kind: 'project', id: 'tenantId:projectId' }` | Insert that exact row with `version = 1`, and select that exact row (`return=representation` and duplicate detection). No other row is readable. |
| `projects.read` | `projects.read` | `{ kind: 'project', id: 'tenantId:projectId' }` | Select that exact row. |
| `projects.save` | `projects.save` | `{ kind: 'project', id: 'tenantId:projectId' }` | Update that exact row; `id`, `tenantId`, and `incarnation` are not updatable. |
| `projects.delete` | `projects.delete` | `{ kind: 'project', id: 'tenantId:projectId' }` | Select and delete that exact row. |
| `projects.reload` | `projects.reload` | `{ kind: 'project', id: 'tenantId:projectId' }` | Select that exact row. |
| `projects.revision` | `projects.revision` | `{ kind: 'project', id: 'tenantId:projectId' }` | Select that exact row to read one immutable revision from its document. |
| `projects.restore` | `projects.restore` | `{ kind: 'project', id: 'tenantId:projectId' }` | Select and update that exact row to save a selected immutable revision as a new revision. |
| `projects.materialize` | `projects.materialize` | `{ kind: 'project', id: 'tenantId:projectId' }` | Select that exact row to materialize one immutable revision. |

The owner adapter reads before updates and deletes, and the database adapter requests
`return=representation` for mutations. The select policy therefore admits the exact row for
`projects.save`, `projects.restore`, and `projects.delete`. A `projects.create` credential may also
select only its exact tenant-qualified row, including when Projects lists tenant records to detect
a duplicate and when the adapter returns the inserted representation. Only `projects.list` grants
tenant-scoped reads. Revision reading and materialization read the project document and select the
requested immutable revision within it; RLS scopes the document to the exact project resource.

Projects supplies atomic `id`, `tenantId`, `version`, and `incarnation` filters for updates and
deletes. The added delete policy does not relax those filters. A restore uses the same update
boundary and CAS behavior as save; neither operation may change identity or incarnation.

## Record identity

The initial migration enforces the canonical Projects identity with `CHECK` constraints that apply to
every writer on `INSERT` and `UPDATE`:

- `tenantId` is nonempty (not blank) and contains no `:`.
- `project.id` is a JSON string matching the canonical slug `^[a-z0-9]+(-[a-z0-9]+)*$`.
- `id` equals `tenantId || ':' || project.id`.

Each predicate is wrapped in `coalesce(..., false)`, so a SQL `NULL` result, such as a missing or
non-string `project.id`, rejects the row instead of passing the constraint. The insert policy also
requires the initial `version = 1`. Because `id` and `tenantId` cannot be updated and `project.id` is
tied to `id`, the project identity cannot drift on update, while `incarnation` remains immutable and
version increments stay under Projects' CAS filters.

This remains source-only schema enforcement. It adds neither a signer nor trusted-host composition,
and it makes no authentication or authorization decision. A configured provider remains solely
responsible for resolving the principal and tenant context and issuing a credential only after its
own explicit allow decision. Studio, Projects, and the migration remain independent of a provider,
membership table, role catalog, and Cerbos.
