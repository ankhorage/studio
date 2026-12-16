# Supabase project authorization decision

The application-owned `public.projects` migration persists the exact published
`@ankhorage/projects` 0.12.0 record envelope:

- `id`: tenant-qualified text primary key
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
- `@ankhorage/db-supabase` can forward the verified caller access token to Supabase so RLS evaluates
  that caller rather than the anonymous role.

The published `@ankhorage/authz-cerbos` 0.2.0 adapter does not yet expose generic project CRUD,
tenant-list, or permission-grant/revocation authorization. Its only published decision surface is
the trusted external API broker's `execute` action. Consequently Studio cannot safely derive RLS
policies or database grants for project listing, reads, mutations, or authorization administration
from the configured provider.

The migration therefore enables RLS and revokes direct `anon` and `authenticated` table access;
it deliberately creates no permissive policy. This is fail-closed schema preparation, not cloud-host
integration. It prevents direct client access without inventing a Supabase identity mapping,
hardcoded roles, blanket authenticated-user access, or a service-role bypass.

The exact owner gap is a published authorization-provider capability that lets a trusted Studio host
authorize project and tenant list/read/create/update/delete plus grant/revoke operations, and securely
enforce those decisions for caller-scoped Supabase access. Once available, the host can resolve all
resource context server-side, authorize each operation before creating the caller-scoped
`@ankhorage/db-supabase` adapter, and add matching least-privilege RLS policies and grants. That
future composition must not trust frontend authorization claims or make Projects depend on either
provider.
