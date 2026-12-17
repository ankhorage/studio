-- Canonical @ankhorage/projects 1.0.0 record identity, enforced for every writer. Each predicate is
-- wrapped in coalesce(..., false) because a CHECK constraint accepts SQL NULL (unknown) results.
alter table public.projects
  add constraint projects_tenant_id_valid check (
    coalesce("tenantId" ~ '\S' and position(':' in "tenantId") = 0, false)
  ),
  add constraint projects_project_id_canonical check (
    coalesce(
      jsonb_typeof(project -> 'id') = 'string'
      and (project ->> 'id') ~ '^[a-z0-9]+(-[a-z0-9]+)*$',
      false
    )
  ),
  add constraint projects_id_matches_identity check (
    coalesce(id = "tenantId" || ':' || (project ->> 'id'), false)
  );

create role ankh_projects_enforcer
  nologin
  noinherit
  nosuperuser
  nocreatedb
  nocreaterole
  noreplication
  nobypassrls;

grant ankh_projects_enforcer to authenticator;

revoke all on table public.projects from public, anon, authenticated;
grant usage on schema public to ankh_projects_enforcer;
grant select, insert, update (version, project) on table public.projects to ankh_projects_enforcer;

create policy "projects select authorized operation" on public.projects
  for select
  to ankh_projects_enforcer
  using (
    (select auth.jwt() -> 'ankh_authz' ->> 'effect') = 'allow'
    and (
      (
        (select auth.jwt() -> 'ankh_authz' ->> 'action') = 'projects.list'
        and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'tenant'
        and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = "tenantId"
      )
      or (
        (select auth.jwt() -> 'ankh_authz' ->> 'action') in (
          'projects.create',
          'projects.read',
          'projects.reload',
          'projects.save'
        )
        and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'project'
        and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = id
      )
    )
  );

create policy "projects insert authorized operation" on public.projects
  for insert
  to ankh_projects_enforcer
  with check (
    (select auth.jwt() -> 'ankh_authz' ->> 'effect') = 'allow'
    and (select auth.jwt() -> 'ankh_authz' ->> 'action') = 'projects.create'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'project'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = id
    and version = 1
  );

create policy "projects update authorized operation" on public.projects
  for update
  to ankh_projects_enforcer
  using (
    (select auth.jwt() -> 'ankh_authz' ->> 'effect') = 'allow'
    and (select auth.jwt() -> 'ankh_authz' ->> 'action') = 'projects.save'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'project'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = id
  )
  with check (
    (select auth.jwt() -> 'ankh_authz' ->> 'effect') = 'allow'
    and (select auth.jwt() -> 'ankh_authz' ->> 'action') = 'projects.save'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'project'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = id
  );
