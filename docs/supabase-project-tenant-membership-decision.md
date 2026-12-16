# Supabase project tenant-membership decision

Projects PR #56 defines the portable project-record envelope that Studio will persist through the published caller-scoped `@ankhorage/db-supabase` adapter:

- `id`: tenant-qualified text primary key
- `tenantId`: text
- `incarnation`: UUID-compatible record identity
- `version`: integer
- `project`: JSONB

Studio does not yet have an authoritative mapping from the authenticated Supabase subject to that `tenantId`. Its current API intentionally composes only a loopback-local filesystem repository, and no Studio migration, cloud identity boundary, or membership relation exists in this repository.

The required owner decision is a server-maintained, authoritative membership relation that identifies which `auth.users.id` values belong to each immutable text tenant ID. The decision must also establish the intended create/read/update/delete eligibility and revocation semantics, and identify the schema/owner through which Studio row-level-security policies may query that relation.

Until that decision exists, Studio must not add the application-owned project migration. A frontend tenant claim, user-editable JWT metadata, newly invented membership table, or service-role bypass would not establish verified tenant membership. The published db-supabase adapter remains the required future boundary: the trusted host passes the already verified caller access token to it so Supabase RLS evaluates the caller identity.

Once the membership owner publishes this mapping, Studio can add one application-owned migration with the envelope above, RLS enabled, and authenticated SELECT, INSERT, UPDATE, and DELETE policies. Each policy must verify membership through the authoritative relation; UPDATE must preserve the record identity and tenant scope through both its visibility and new-row checks. This document deliberately does not define a substitute policy or begin Studio Phase B.
